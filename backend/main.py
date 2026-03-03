"""FastAPI backend for LLM Parliament."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uuid
import json
import asyncio

from . import storage
from .council import run_full_council, generate_conversation_title, stage1_collect_responses, stage2_collect_rankings, stage3_synthesize_final, calculate_aggregate_rankings
from .attachments import build_content_with_attachments

app = FastAPI(title="LLM Parliament API")

# Enable CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_session_id(request: Request) -> str:
    """Extract session ID from request headers."""
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="X-Session-ID header required")
    return session_id


def get_conversation_for_session(conversation_id: str, session_id: str) -> dict:
    """Get a conversation and verify it belongs to the session."""
    conversation = storage.get_conversation(conversation_id)
    if conversation is None or conversation.get("session_id") != session_id:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


def build_messages_history(conversation: dict) -> list:
    """Convert stored conversation into LLM-compatible messages list."""
    messages = []
    for msg in conversation["messages"]:
        if msg["role"] == "user":
            content = build_content_with_attachments(
                msg["content"],
                msg.get("attachments")
            )
            messages.append({"role": "user", "content": content})
        elif msg["role"] == "assistant":
            if msg.get("stage3") and msg["stage3"].get("response"):
                messages.append({"role": "assistant", "content": msg["stage3"]["response"]})
    return messages


class CreateConversationRequest(BaseModel):
    """Request to create a new conversation."""
    pass


class FileAttachment(BaseModel):
    """A file attachment with base64-encoded data."""
    filename: str
    mime_type: str
    data: str


class SendMessageRequest(BaseModel):
    """Request to send a message in a conversation."""
    content: str
    attachments: Optional[List[FileAttachment]] = None


class ConversationMetadata(BaseModel):
    """Conversation metadata for list view."""
    id: str
    created_at: str
    title: str
    message_count: int


class Conversation(BaseModel):
    """Full conversation with all messages."""
    id: str
    created_at: str
    title: str
    messages: List[Dict[str, Any]]


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "ok", "service": "LLM Parliament API"}


@app.get("/api/conversations", response_model=List[ConversationMetadata])
async def list_conversations(request: Request):
    """List all conversations (metadata only)."""
    session_id = get_session_id(request)
    return storage.list_conversations(session_id=session_id)


@app.post("/api/conversations", response_model=Conversation)
async def create_conversation(request: Request, body: CreateConversationRequest):
    """Create a new conversation."""
    session_id = get_session_id(request)
    conversation_id = str(uuid.uuid4())
    conversation = storage.create_conversation(conversation_id, session_id=session_id)
    return conversation


@app.get("/api/conversations/{conversation_id}", response_model=Conversation)
async def get_conversation(conversation_id: str, request: Request):
    """Get a specific conversation with all its messages."""
    session_id = get_session_id(request)
    conversation = get_conversation_for_session(conversation_id, session_id)
    return conversation


@app.delete("/api/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str, request: Request):
    """Delete a conversation."""
    session_id = get_session_id(request)
    # Verify ownership before deleting
    get_conversation_for_session(conversation_id, session_id)
    storage.delete_conversation(conversation_id)
    return {"status": "deleted"}


@app.post("/api/conversations/{conversation_id}/message")
async def send_message(conversation_id: str, request: Request, body: SendMessageRequest):
    """
    Send a message and run the 3-stage council process.
    Returns the complete response with all stages.
    """
    session_id = get_session_id(request)
    conversation = get_conversation_for_session(conversation_id, session_id)

    # Check if this is the first message
    is_first_message = len(conversation["messages"]) == 0

    # Add user message with optional attachments
    storage.add_user_message(conversation_id, body.content, attachments=body.attachments)

    # If this is the first message, generate a title
    if is_first_message:
        title = await generate_conversation_title(body.content)
        storage.update_conversation_title(conversation_id, title)

    # Build conversation history for multi-turn context
    conversation = storage.get_conversation(conversation_id)
    messages_history = build_messages_history(conversation)

    # Run the 3-stage council process with conversation history
    stage1_results, stage2_results, stage3_result, metadata = await run_full_council(
        messages_history
    )

    # Add assistant message with all stages
    storage.add_assistant_message(
        conversation_id,
        stage1_results,
        stage2_results,
        stage3_result
    )

    # Return the complete response with metadata
    return {
        "stage1": stage1_results,
        "stage2": stage2_results,
        "stage3": stage3_result,
        "metadata": metadata
    }


@app.post("/api/conversations/{conversation_id}/message/stream")
async def send_message_stream(conversation_id: str, request: Request, body: SendMessageRequest):
    """
    Send a message and stream the 3-stage council process.
    Returns Server-Sent Events as each stage completes.
    """
    session_id = get_session_id(request)
    conversation = get_conversation_for_session(conversation_id, session_id)

    # Check if this is the first message
    is_first_message = len(conversation["messages"]) == 0

    async def event_generator():
        try:
            # Add user message with optional attachments
            storage.add_user_message(conversation_id, body.content, attachments=body.attachments)

            # Build conversation history for multi-turn context
            conv = storage.get_conversation(conversation_id)
            messages_history = build_messages_history(conv)
            user_query = messages_history[-1]["content"]

            # Start title generation in parallel (don't await yet)
            title_task = None
            if is_first_message:
                title_task = asyncio.create_task(generate_conversation_title(user_query))

            # Stage 1: Collect responses
            yield f"data: {json.dumps({'type': 'stage1_start'})}\n\n"
            stage1_results = await stage1_collect_responses(messages_history)
            yield f"data: {json.dumps({'type': 'stage1_complete', 'data': stage1_results})}\n\n"

            # Stage 2: Collect rankings
            yield f"data: {json.dumps({'type': 'stage2_start'})}\n\n"
            stage2_results, label_to_model = await stage2_collect_rankings(user_query, stage1_results)
            aggregate_rankings = calculate_aggregate_rankings(stage2_results, label_to_model)
            yield f"data: {json.dumps({'type': 'stage2_complete', 'data': stage2_results, 'metadata': {'label_to_model': label_to_model, 'aggregate_rankings': aggregate_rankings}})}\n\n"

            # Stage 3: Synthesize final answer
            yield f"data: {json.dumps({'type': 'stage3_start'})}\n\n"
            stage3_result = await stage3_synthesize_final(messages_history, stage1_results, stage2_results)
            yield f"data: {json.dumps({'type': 'stage3_complete', 'data': stage3_result})}\n\n"

            # Wait for title generation if it was started
            if title_task:
                title = await title_task
                storage.update_conversation_title(conversation_id, title)
                yield f"data: {json.dumps({'type': 'title_complete', 'data': {'title': title}})}\n\n"

            # Save complete assistant message
            storage.add_assistant_message(
                conversation_id,
                stage1_results,
                stage2_results,
                stage3_result
            )

            # Send completion event
            yield f"data: {json.dumps({'type': 'complete'})}\n\n"

        except Exception as e:
            # Send error event
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
