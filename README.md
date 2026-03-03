# LLM Parliament

Multiple AI models debate, vote, and deliver the best answer.

Instead of asking a single AI, LLM Parliament sends your question to a panel of top models — they each respond independently, anonymously rank each other's work, and a Chairman synthesizes the final answer from their collective wisdom.

## How It Works

When you submit a question, three stages run in sequence:

**Stage 1 — Open Debate:** Your question is sent to all parliament members (GPT-5.1, Gemini 3.1 Pro, Claude 4.6 Sonnet, Grok 4.1) in parallel. Each model responds independently. You can inspect every response in a tabbed view.

**Stage 2 — Anonymous Voting:** Each model receives all responses with identities hidden (Response A, B, C, D) and ranks them by accuracy and insight. This prevents models from playing favorites. You can read every evaluation and verify the parsed rankings.

**Stage 3 — Speaker's Verdict:** The Chairman (Claude 4.6 Opus) reviews all responses and rankings, then synthesizes a single final answer representing the parliament's collective intelligence.

## Features

- **Multi-Turn Conversations** — Follow-up questions carry full context, so the parliament remembers what was discussed
- **Web Search** — Models can search the web for current information before answering, with search queries visible in the UI
- **File Attachments** — Attach images, PDFs, text files, and CSVs to your questions
- **Session Privacy** — Each browser gets an anonymous session; your conversations are isolated from other users
- **Streaming Responses** — Watch each stage complete in real-time with a visual pipeline indicator
- **Full Transparency** — Inspect every model's raw response, evaluation text, and parsed rankings

## Setup

### 1. Install Dependencies

Requires [Python 3.10+](https://www.python.org/) and [Node.js](https://nodejs.org/).

The project uses [uv](https://docs.astral.sh/uv/) for Python package management.

```bash
# Backend
uv sync

# Frontend
cd frontend && npm install && cd ..
```

### 2. Configure API Key

Create a `.env` file in the project root:

```
OPENROUTER_API_KEY=sk-or-v1-your-key-here
TAVILY_API_KEY=tvly-your-key-here  # Optional: enables web search for models
```

Get your API keys at [openrouter.ai](https://openrouter.ai/) and [tavily.com](https://tavily.com/) (optional).

### 3. Run

```bash
./start.sh
```

Then open [http://localhost:5173](http://localhost:5173).

Or run manually in two terminals:

```bash
# Terminal 1 — Backend
uv run python -m backend.main

# Terminal 2 — Frontend
cd frontend && npm run dev
```

### 4. Configure Models (Optional)

Edit `backend/config.py` to change parliament members or the chairman:

```python
COUNCIL_MODELS = [
    "openai/gpt-5.1",
    "google/gemini-3.1-pro-preview",
    "anthropic/claude-4.6-sonnet-20260217",
    "x-ai/grok-4.1-fast",
]

CHAIRMAN_MODEL = "anthropic/claude-4.6-opus-20260205"
```

Any model available on [OpenRouter](https://openrouter.ai/models) can be used.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, Python 3.10+, async httpx |
| Frontend | React 19, Vite |
| API Gateway | OpenRouter (unified access to all major LLMs) |
| Storage | JSON files (`data/conversations/`) |
| Packages | uv (Python), npm (JavaScript) |

## Author

**Adeel Iqbal**
- Email: adeelmemon096@yahoo.com
- LinkedIn: [linkedin.com/in/adeeliqbalmemon](https://linkedin.com/in/adeeliqbalmemon)
