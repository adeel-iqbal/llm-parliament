# 🏛️ LLM Parliament

**Multiple AI models debate, vote, and deliver the best answer.**

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.121-009688?style=flat&logo=fastapi&logoColor=white)
![OpenRouter](https://img.shields.io/badge/API-OpenRouter-FF6B35?style=flat)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

> Built on top of [Andrej Karpathy's LLM Council](https://github.com/karpathy/llm-council) — extended with web search, file attachments, multi-turn conversations, real-time streaming, and a polished dark-theme UI.

Instead of trusting a single AI's answer, LLM Parliament assembles a panel of the world's top models. They each respond independently, anonymously critique each other, and a Chairman synthesizes the best possible final answer from their collective wisdom.

---

## 🎬 How It Works

```
Your Question
     │
     ▼
┌─────────────────────────────────────────────────────────┐
│  STAGE 1 — Open Debate                                  │
│                                                         │
│  GPT-5.1 ──────────────────────────────► Response A    │
│  Gemini 3.1 Pro ───────────────────────► Response B    │  (parallel)
│  Claude Sonnet 4.6 ────────────────────► Response C    │
│  Grok 4.1 ─────────────────────────────► Response D    │
│                       ↑                                 │
│               [Web Search if needed]                    │
└─────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────┐
│  STAGE 2 — Anonymous Peer Review                        │
│                                                         │
│  Each model receives A/B/C/D (identities hidden)        │
│  and ranks them by accuracy and insight                 │
│                                                         │
│  Aggregate: C > A > D > B  (example)                   │
└─────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────┐
│  STAGE 3 — Chairman's Verdict                           │
│                                                         │
│  Claude Opus 4.6 reads all responses + all rankings     │
│  and synthesizes the definitive final answer            │
└─────────────────────────────────────────────────────────┘
     │
     ▼
  ✅ Best answer, transparently derived
```

The anonymization in Stage 2 is key — models can't play favorites when they don't know who wrote what.

---

## ✨ Features

- 🔍 **Web Search** — Models autonomously search the web via [Tavily](https://tavily.com/) for up-to-date information; every search query is visible in the UI
- 📎 **File Attachments** — Attach images, PDFs, text files, and CSVs for multimodal analysis
- 💬 **Multi-Turn Conversations** — Follow-up questions carry full context; the parliament remembers what was discussed
- 📡 **Real-Time Streaming** — A visual 3-step pipeline indicator shows each stage completing live via Server-Sent Events
- 🔒 **Session Privacy** — Each browser gets an anonymous session; conversations are fully isolated from other users
- 📊 **Full Transparency** — Inspect every model's raw response, evaluation text, parsed rankings, and aggregate scores side by side
- 🥇 **Aggregate Rankings** — Gold/silver/bronze badges show which model the parliament collectively rated highest
- 🌙 **Dark Theme UI** — Polished design with CSS custom properties, Inter font, and responsive mobile layout
- ✍️ **GFM Markdown** — Tables, strikethrough, code blocks, and all GitHub Flavored Markdown rendered beautifully

---

## 🆚 What This Fork Adds

Karpathy's original [LLM Council](https://github.com/karpathy/llm-council) is a brilliant weekend hack that pioneered the multi-LLM deliberation concept. This fork builds significantly on that foundation:

| Feature | Original | LLM Parliament |
|---|---|---|
| Web search (tool use) | — | ✅ Tavily, with per-model query chips |
| File attachments | — | ✅ Images, PDFs, text, CSV |
| Multi-turn conversations | — | ✅ Full history across all stages |
| Conversation persistence | — | ✅ JSON storage with session isolation |
| Real-time streaming | — | ✅ SSE stage-by-stage pipeline |
| Dark theme UI | — | ✅ Polished, responsive, mobile-ready |
| Markdown rendering | — | ✅ GFM tables, strikethrough, code blocks |
| Aggregate ranking display | — | ✅ Gold/silver/bronze badges + avg scores |
| Peer review transparency | — | ✅ Raw evaluations + parsed ranking validation |
| Session isolation | — | ✅ Anonymous UUID sessions, no login |
| Model-configurable | ✅ | ✅ Any model on OpenRouter |

---

## 🛠️ Setup

### Prerequisites

- [Python 3.10+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/)
- [uv](https://docs.astral.sh/uv/) — fast Python package manager

Install `uv` (if not already):
```bash
# macOS / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh

# Windows (PowerShell)
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

### 1. Clone & Install

```bash
git clone https://github.com/adeel-iqbal/llm-parliament
cd llm-parliament

# Backend
uv sync

# Frontend
cd frontend && npm install && cd ..
```

### 2. Configure API Keys

Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
TAVILY_API_KEY=tvly-your-key-here   # Optional — enables web search
```

Get your keys:
- **OpenRouter** (required): [openrouter.ai](https://openrouter.ai/) — unified access to GPT, Gemini, Claude, Grok, and more
- **Tavily** (optional): [tavily.com](https://tavily.com/) — enables real-time web search for models

### 3. Run

```bash
./start.sh
```

Then open [http://localhost:5173](http://localhost:5173).

Or run manually in two terminals:

```bash
# Terminal 1 — Backend (port 8001)
uv run python -m backend.main

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

### 4. Configure Models (Optional)

Edit [`backend/config.py`](backend/config.py) to swap parliament members or the chairman:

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

---

## 🗂️ Project Structure

```
llm-parliament/
├── backend/
│   ├── config.py          # Models, API keys, settings
│   ├── main.py            # FastAPI app, endpoints, SSE streaming
│   ├── council.py         # 3-stage deliberation orchestration (core logic)
│   ├── openrouter.py      # Async LLM client, parallel queries, tool calling
│   ├── tavily.py          # Web search tool integration
│   ├── attachments.py     # Multimodal content builder (images, PDFs, text)
│   └── storage.py         # JSON conversation persistence
│
├── frontend/src/
│   ├── App.jsx            # Main app controller, state management
│   ├── api.js             # Backend API client, SSE stream reader
│   ├── components/
│   │   ├── ChatInterface.jsx   # Chat UI, stage pipeline, file attachments
│   │   ├── Stage1.jsx          # Tabbed individual model responses
│   │   ├── Stage2.jsx          # Peer rankings, aggregate scores
│   │   ├── Stage3.jsx          # Chairman's final answer
│   │   └── Sidebar.jsx         # Conversation list with date grouping
│   ├── theme.css          # Design tokens (colors, spacing, shadows)
│   └── index.css          # Global styles, markdown rendering
│
├── data/conversations/    # Persisted conversation JSON files
├── pyproject.toml         # Python dependencies (uv)
├── start.sh               # One-command startup script
└── .env                   # API keys (not committed)
```

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI, Python 3.10+, async httpx, uvicorn |
| Frontend | React 19, Vite, react-markdown, remark-gfm |
| LLM API | OpenRouter — unified access to all major providers |
| Web Search | Tavily Search API |
| Streaming | Server-Sent Events (SSE) |
| PDF Parsing | pypdf |
| Storage | JSON files in `data/conversations/` |
| Package mgmt | [uv](https://docs.astral.sh/uv/) (Python), npm (JavaScript) |

---

## 💡 Why Multi-Model Deliberation?

Single-model answers have blind spots — every model has biases, knowledge gaps, and stylistic tendencies. By routing questions through multiple frontier models and having them critique each other anonymously, LLM Parliament:

- **Reduces hallucinations** — errors that survive one model rarely survive four
- **Surfaces disagreements** — when models diverge, it signals genuine uncertainty
- **Leverages specialization** — different models excel at different reasoning styles
- **Provides accountability** — you can inspect every step of the reasoning process

---

## 🙏 Acknowledgments

This project is built on top of [Andrej Karpathy's LLM Council](https://github.com/karpathy/llm-council), which he originally created as a weekend hack to explore evaluating multiple LLMs side by side. The core 3-stage deliberation concept — independent responses, anonymized peer review, and chairman synthesis — comes entirely from his work. All credit for the original idea goes to him.

---

## 👤 Author

**Adeel Iqbal**
- 📧 adeelmemon096@yahoo.com
- 🔗 [linkedin.com/in/adeeliqbalmemon](https://linkedin.com/in/adeeliqbalmemon)
