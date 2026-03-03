"""OpenRouter API client for making LLM requests."""

import json
import httpx
from typing import List, Dict, Any, Optional
from .config import OPENROUTER_API_KEY, OPENROUTER_API_URL, MAX_TOOL_ITERATIONS
from .tavily import execute_tavily_search, format_search_results


async def query_model(
    model: str,
    messages: List[Dict[str, str]],
    timeout: float = 120.0
) -> Optional[Dict[str, Any]]:
    """
    Query a single model via OpenRouter API.

    Args:
        model: OpenRouter model identifier (e.g., "openai/gpt-4o")
        messages: List of message dicts with 'role' and 'content'
        timeout: Request timeout in seconds

    Returns:
        Response dict with 'content' and optional 'reasoning_details', or None if failed
    """
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": model,
        "messages": messages,
    }

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(
                OPENROUTER_API_URL,
                headers=headers,
                json=payload
            )
            response.raise_for_status()

            data = response.json()
            message = data['choices'][0]['message']

            return {
                'content': message.get('content'),
                'reasoning_details': message.get('reasoning_details')
            }

    except Exception as e:
        print(f"Error querying model {model}: {e}")
        return None


async def query_models_parallel(
    models: List[str],
    messages: List[Dict[str, str]]
) -> Dict[str, Optional[Dict[str, Any]]]:
    """
    Query multiple models in parallel.

    Args:
        models: List of OpenRouter model identifiers
        messages: List of message dicts to send to each model

    Returns:
        Dict mapping model identifier to response dict (or None if failed)
    """
    import asyncio

    # Create tasks for all models
    tasks = [query_model(model, messages) for model in models]

    # Wait for all to complete
    responses = await asyncio.gather(*tasks)

    # Map models to their responses
    return {model: response for model, response in zip(models, responses)}


async def _execute_tool_call(tool_call: Dict[str, Any]) -> str:
    """Execute a tool call and return the result as a string."""
    func = tool_call.get("function", {})
    name = func.get("name", "")

    if name == "web_search":
        try:
            args = json.loads(func.get("arguments", "{}"))
        except json.JSONDecodeError:
            return "Failed to parse tool arguments."
        query = args.get("query", "")
        if not query:
            return "No search query provided."
        results = await execute_tavily_search(query)
        return format_search_results(results)

    return f"Unknown tool: {name}"


async def query_model_with_tools(
    model: str,
    messages: List[Dict[str, Any]],
    tools: List[Dict[str, Any]] = None,
    max_iterations: int = MAX_TOOL_ITERATIONS,
    timeout: float = 120.0
) -> Optional[Dict[str, Any]]:
    """
    Query a model with optional tool-calling support.

    Handles the tool-use loop: model requests a tool → we execute it →
    return results → model continues. Capped at max_iterations.

    Returns:
        Dict with 'content', optional 'reasoning_details', and 'search_queries' list.
        None on complete failure.
    """
    search_queries = []
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            for iteration in range(max_iterations + 1):
                payload = {
                    "model": model,
                    "messages": messages,
                }

                # Include tools unless we're on the final forced iteration
                if tools and iteration < max_iterations:
                    payload["tools"] = tools

                response = await client.post(
                    OPENROUTER_API_URL,
                    headers=headers,
                    json=payload
                )
                response.raise_for_status()

                data = response.json()
                message = data['choices'][0]['message']

                tool_calls = message.get('tool_calls')
                if tool_calls and iteration < max_iterations:
                    # Model wants to use tools — execute them
                    messages.append(message)

                    for tc in tool_calls:
                        # Track search queries for frontend display
                        if tc.get("function", {}).get("name") == "web_search":
                            try:
                                args = json.loads(tc["function"].get("arguments", "{}"))
                                if args.get("query"):
                                    search_queries.append(args["query"])
                            except json.JSONDecodeError:
                                pass

                        result_text = await _execute_tool_call(tc)
                        messages.append({
                            "role": "tool",
                            "tool_call_id": tc["id"],
                            "content": result_text,
                        })
                    continue

                # Model produced a final text response
                return {
                    'content': message.get('content'),
                    'reasoning_details': message.get('reasoning_details'),
                    'search_queries': search_queries,
                }

    except Exception as e:
        print(f"Error querying model {model} with tools: {e}")

    # Fallback: retry without tools if tool-calling failed
    fallback = await query_model(model, messages[:1] if not messages else messages)
    if fallback:
        fallback['search_queries'] = []
    return fallback


async def query_models_parallel_with_tools(
    models: List[str],
    messages: List[Dict[str, Any]],
    tools: List[Dict[str, Any]] = None,
    max_iterations: int = MAX_TOOL_ITERATIONS
) -> Dict[str, Optional[Dict[str, Any]]]:
    """
    Query multiple models in parallel, each with independent tool-calling loops.
    Each model gets its own copy of messages so tool-call history doesn't leak.
    """
    import asyncio
    import copy

    tasks = [
        query_model_with_tools(model, copy.deepcopy(messages), tools, max_iterations)
        for model in models
    ]
    responses = await asyncio.gather(*tasks)
    return {model: response for model, response in zip(models, responses)}
