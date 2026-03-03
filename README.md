# 🏛️ LLM Parliament

**Multiple AI models debate, vote, and deliver the best answer.**

> Built on top of [Andrej Karpathy's LLM Council](https://github.com/karpathy/llm-council) — extended with web search, file attachments, multi-turn conversations, and a polished dark-theme UI.

Instead of asking a single AI, LLM Parliament sends your question to a panel of top models — they each respond independently, anonymously rank each other's work, and a Chairman synthesizes the final answer from their collective wisdom.

---

## ⚙️ How It Works

When you submit a question, three stages run in sequence:

**Stage 1 — Open Debate:** Your question goes to all parliament members (GPT-5.1, Gemini 3.1 Pro, Claude 4.6 Sonnet, Grok 4.1) in parallel. Each model responds independently — and can search the web for current information if needed.

**Stage 2 — Anonymous Voting:** Each model receives all responses with identities hidden (Response A, B, C, D) and ranks them by accuracy and insight. Anonymization prevents models from playing favorites.

**Stage 3 — Chairman's Verdict:** The Chairman (Claude 4.6 Opus) reviews all responses and rankings, then synthesizes a single final answer representing the parliament's collective intelligence.

---

## ✨ Features

- 🔍 **Web Search** — Models autonomously search the web via [Tavily](https://tavily.com/) for up-to-date information; search queries are visible in the UI
- 📎 **File Attachments** — Attach images, PDFs, text files, and CSVs to your questions for multimodal analysis
- 💬 **Multi-Turn Conversations** — Follow-up questions carry full context, so the parliament remembers what was discussed
- 🔒 **Session Privacy** — Each browser gets an anonymous session; conversations are isolated from other users
- 📊 **Full Transparency** — Inspect every model's raw response, evaluation text, parsed rankings, and aggregate scores
- 🚀 **Progressive Pipeline** — A visual 3-step pipeline indicator shows each stage completing in real-time via Server-Sent Events

---

## 🆕 What This Fork Adds

Karpathy's original [LLM Council](https://github.com/karpathy/llm-council) is a brilliant weekend hack that pioneered the multi-LLM deliberation concept. This fork builds on that foundation with:

| Feature | Original | This Fork |
|---------|----------|-----------|
| Web search (tool use) | — | ✅ Tavily integration with per-model search tracking |
| File attachments | — | ✅ Images, PDFs, text, CSV |
| Multi-turn conversations | — | ✅ Full conversation history across stages |
| Conversation persistence | — | ✅ JSON storage with session isolation |
| Dark theme UI | — | ✅ Polished dark theme with design tokens |
| Markdown rendering | — | ✅ GFM tables, strikethrough, code blocks |
| Model-configurable | ✅ | ✅ Any OpenRouter model |

---

## 🛠️ Setup

### 1. Install Dependencies

Requires [Python 3.10+](https://www.python.org/) and [Node.js](https://nodejs.org/).

```bash
# Backend (uses uv for package management)
uv sync

# Frontend
cd frontend && npm install && cd ..
```

### 2. Configure API Keys

Create a `.env` file in the project root:

```
OPENROUTER_API_KEY=sk-or-v1-your-key-here
TAVILY_API_KEY=tvly-your-key-here  # Optional: enables web search
```

Get your keys at [openrouter.ai](https://openrouter.ai/) and [tavily.com](https://tavily.com/) (optional).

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

Edit `backend/config.py` to swap parliament members or the chairman:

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

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, Python 3.10+, async httpx |
| Frontend | React 19, Vite |
| API Gateway | OpenRouter (unified access to all major LLMs) |
| Web Search | Tavily Search API |
| Storage | JSON files (`data/conversations/`) |
| Packages | [uv](https://docs.astral.sh/uv/) (Python), npm (JavaScript) |

---

## 🙏 Acknowledgments

This project is built on top of [Andrej Karpathy's LLM Council](https://github.com/karpathy/llm-council), which he originally created as a weekend hack to explore evaluating multiple LLMs side by side. The core 3-stage deliberation concept — independent responses, anonymized peer review, and chairman synthesis — comes from his work. All credit for the original idea goes to him.

---

## 👤 Author

**Adeel Iqbal**
- 📧 adeelmemon096@yahoo.com
- 🔗 [linkedin.com/in/adeeliqbalmemon](https://linkedin.com/in/adeeliqbalmemon)
