# CLAUDE.md - Technical Notes for LLM Parliament

This file contains technical details, architectural decisions, and important implementation notes for future development sessions.

## Project Overview

LLM Parliament is a 3-stage deliberation system where multiple LLMs collaboratively answer user questions. The key innovation is anonymized peer review in Stage 2, preventing models from playing favorites.

## Architecture

### Backend Structure (`backend/`)

**`config.py`**
- Contains `COUNCIL_MODELS` (list of OpenRouter model identifiers)
- Contains `CHAIRMAN_MODEL` (model that synthesizes final answer)
- Uses environment variables `OPENROUTER_API_KEY` and optional `TAVILY_API_KEY` from `.env`
- `MAX_TOOL_ITERATIONS = 3` caps the tool-calling loop per model
- Backend runs on **port 8001** (NOT 8000 - user had another app on 8000)

**`openrouter.py`**
- `query_model()`: Single async model query (used by Stage 2, Stage 3)
- `query_models_parallel()`: Parallel queries using `asyncio.gather()`
- `query_model_with_tools()`: Tool-calling loop — sends tools array, handles tool_calls responses, executes tools, loops up to MAX_TOOL_ITERATIONS
- `query_models_parallel_with_tools()`: Parallel version with `copy.deepcopy(messages)` for isolation
- Falls back to `query_model()` if a model doesn't support tool calling
- Returns dict with 'content', optional 'reasoning_details', and 'search_queries' list

**`tavily.py`**
- `TAVILY_TOOL_DEFINITION`: OpenAI-compatible tool schema for `web_search`
- `execute_tavily_search(query)`: Calls Tavily REST API, returns top 5 results
- `format_search_results()`: Formats results into readable text for the model
- Only active when `TAVILY_API_KEY` is set; otherwise system works without search

**`council.py`** - The Core Logic
- `stage1_collect_responses(messages_history)`: Parallel queries to all parliament models with full conversation history and optional web search tools
- `stage2_collect_rankings()`:
  - Anonymizes responses as "Response A, B, C, etc."
  - Creates `label_to_model` mapping for de-anonymization
  - Prompts models to evaluate and rank (with strict format requirements)
  - Returns tuple: (rankings_list, label_to_model_dict)
  - Each ranking includes both raw text and `parsed_ranking` list
- `stage3_synthesize_final(messages_history, ...)`: Chairman synthesizes from all responses + rankings with conversation context
- `parse_ranking_from_text()`: Extracts "FINAL RANKING:" section, handles both numbered lists and plain format
- `calculate_aggregate_rankings()`: Computes average rank position across all peer evaluations

**`attachments.py`**
- `build_content_with_attachments()`: Converts text + file attachments into OpenAI-compatible multimodal content
- Images → `image_url` content parts with base64 data
- PDFs → text extraction via pypdf
- Text/CSV → decoded and included as text blocks

**`storage.py`**
- JSON-based conversation storage in `data/conversations/`
- Each conversation: `{id, session_id, created_at, title, messages[]}`
- User messages: `{role, content, attachments?}`
- Assistant messages: `{role, stage1, stage2, stage3}`
- Session isolation: conversations tagged with creator's session_id
- Note: metadata (label_to_model, aggregate_rankings) is NOT persisted to storage, only returned via API

**`main.py`**
- FastAPI app with CORS enabled for localhost:5173 and localhost:3000
- Session isolation via `X-Session-ID` header on all requests
- `build_messages_history()`: Converts stored messages to OpenRouter chat format (assistant messages use stage3 chairman response)
- POST `/api/conversations/{id}/message/stream` streams SSE events as each stage completes
- DELETE `/api/conversations/{id}` with session ownership verification

### Frontend Structure (`frontend/src/`)

**`api.js`**
- `getSessionId()`: Generates/stores anonymous session ID in localStorage
- All API calls include `X-Session-ID` header for session isolation
- `sendMessageStream()`: Supports file attachments in request body

**`App.jsx`**
- Main orchestration: manages conversations list, current conversation, sidebar state
- Handles message sending with SSE streaming and metadata storage
- Delete conversation with state cleanup

**`components/ChatInterface.jsx`**
- Stage pipeline indicator (animated 3-step progress)
- Skeleton loaders during stage processing
- Welcome screen with feature cards
- File attachment UI (paperclip button, preview chips, in-message display)
- Responsive hamburger menu for mobile sidebar toggle

**`components/Sidebar.jsx`**
- Date-grouped conversation list (Today, Yesterday, Previous 7 Days, Older)
- Delete button (visible on hover) with confirmation dialog
- Mobile responsive with overlay pattern

**`components/Stage1.jsx`**
- Pill-style tabs with provider color dots
- Search badge (🔍) on tabs for models that used web search
- Search query chips showing what each model searched for
- Fade-in animation on tab content switch

**`components/Stage2.jsx`**
- Tab view showing RAW evaluation text from each model
- De-anonymization happens CLIENT-SIDE for display (models receive anonymous labels)
- Shows "Extracted Ranking" below each evaluation for validation
- Aggregate rankings with gold/silver/bronze badges

**`components/Stage3.jsx`**
- Final synthesized answer from chairman
- Green-tinted card with chairman badge

**Styling**
- Dark theme with CSS custom properties in `theme.css`
- Design tokens: colors, typography, radius, shadows, transitions
- Inter font loaded from Google Fonts
- Global markdown styling in `index.css` with `.markdown-content` class
- Responsive breakpoints at 768px for mobile

## Key Design Decisions

### Multi-Turn Context
- Full conversation history passed to Stage 1 models and Stage 3 chairman
- Stage 2 ranking only uses latest query (self-contained prompt)
- Assistant messages in history use Stage 3 chairman response (not verbose Stage 1/2 content)

### Session Isolation
- Anonymous browser-based sessions via `crypto.randomUUID()` stored in localStorage
- `X-Session-ID` header on every API request
- Backend filters conversations by session_id
- No login system needed — simple, privacy-preserving

### File Attachments
- Base64 encoded in frontend, sent in JSON body
- Backend converts to OpenAI multimodal content parts format
- Images → `image_url` type, PDFs → text extraction, text files → inline text
- Stored in conversation JSON for persistence

### Web Search (Tool Use)
- Uses OpenRouter's tool-calling pass-through (OpenAI-compatible format)
- Only enabled in Stage 1 — Stage 2 ranking and Stage 3 synthesis have no tools
- System prompt injects today's date (`datetime.now()`) so models search with correct temporal context
- System prompt instructs models to MUST use search and keep responses concise
- Tool-calling loop capped at `MAX_TOOL_ITERATIONS` (3) to prevent infinite loops
- On final iteration, tools are stripped from payload to force a text response
- Graceful fallback: if a model doesn't support tool calling, retries without tools
- `search_queries` list tracked per model and displayed in frontend as chips
- Entire feature is opt-in: without `TAVILY_API_KEY`, no tools are sent

### Markdown Rendering
- Uses `react-markdown` with `remark-gfm` plugin for GitHub Flavored Markdown
- Supports tables, strikethrough, and other GFM features across all stages
- Table styles defined in `index.css` under `.markdown-content`

### Stage 2 Prompt Format
The Stage 2 prompt is very specific to ensure parseable output:
```
1. Evaluate each response individually first
2. Provide "FINAL RANKING:" header
3. Numbered list format: "1. Response C", "2. Response A", etc.
4. No additional text after ranking section
```

### De-anonymization Strategy
- Models receive: "Response A", "Response B", etc.
- Backend creates mapping: `{"Response A": "openai/gpt-5.1", ...}`
- Frontend displays model names in **bold** for readability
- This prevents bias while maintaining transparency

### Error Handling Philosophy
- Continue with successful responses if some models fail (graceful degradation)
- Never fail the entire request due to single model failure
- Log errors but don't expose to user unless all models fail

## Important Implementation Details

### Relative Imports
All backend modules use relative imports (e.g., `from .config import ...`) not absolute imports. This is critical for Python's module system to work correctly when running as `python -m backend.main`.

### Port Configuration
- Backend: 8001
- Frontend: 5173 (Vite default)
- Update both `backend/main.py` and `frontend/src/api.js` if changing

### Restart Gotcha
When restarting, always kill the old backend process first. If the old process is still on port 8001, the new backend silently fails and all requests hit the stale code.

### Model Configuration
Models are hardcoded in `backend/config.py`. Chairman can be same or different from parliament members.

## Common Gotchas

1. **Module Import Errors**: Always run backend as `python -m backend.main` from project root, not from backend directory
2. **CORS Issues**: Frontend must match allowed origins in `main.py` CORS middleware
3. **Ranking Parse Failures**: If models don't follow format, fallback regex extracts any "Response X" patterns in order
4. **Missing Metadata**: Metadata is ephemeral (not persisted), only available in API responses
5. **Port Already In Use**: Kill old processes before restarting — new backend fails silently if port is taken

## Data Flow Summary

```
User Query (+ optional file attachments)
    ↓
Build messages_history from stored conversation
    ↓
Stage 1: Parallel queries with full history → [individual responses]
    ↓
Stage 2: Anonymize → Parallel ranking queries → [evaluations + parsed rankings]
    ↓
Aggregate Rankings Calculation → [sorted by avg position]
    ↓
Stage 3: Chairman synthesis with full context
    ↓
Stream SSE events: {stage1, stage2, stage3, metadata}
    ↓
Frontend: Display with animated pipeline + tabs + validation UI
```

The entire flow is async/parallel where possible to minimize latency.
