"""Configuration for LLM Parliament."""

import os
from dotenv import load_dotenv

load_dotenv()

# OpenRouter API key
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# Tavily API key for web search
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")

# Max tool-calling iterations per model (prevents infinite loops)
MAX_TOOL_ITERATIONS = 3

# Council members - list of OpenRouter model identifiers
COUNCIL_MODELS = [
    "openai/gpt-5.1",
    "google/gemini-3.1-pro-preview",
    "anthropic/claude-4.6-sonnet-20260217",
    "x-ai/grok-4.1-fast",
]

# Chairman model - synthesizes final response
CHAIRMAN_MODEL = "anthropic/claude-4.6-opus-20260205"

# OpenRouter API endpoint
OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"

# Data directory for conversation storage
DATA_DIR = "data/conversations"
