"""Tavily web search integration for council models."""

import json
import httpx
from typing import Dict, Any
from .config import TAVILY_API_KEY

TAVILY_API_URL = "https://api.tavily.com/search"

# OpenAI-compatible tool definition for web search
TAVILY_TOOL_DEFINITION = {
    "type": "function",
    "function": {
        "name": "web_search",
        "description": "Search the web for current information. Use this when the question requires up-to-date facts, recent events, real-time data, or information you're uncertain about.",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "The search query to look up on the web"
                }
            },
            "required": ["query"]
        }
    }
}


async def execute_tavily_search(query: str) -> Dict[str, Any]:
    """
    Execute a web search via Tavily API.

    Returns:
        Dict with 'results' list (each having title, url, content)
        or 'error' string on failure.
    """
    if not TAVILY_API_KEY:
        return {"error": "Tavily API key not configured"}

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                TAVILY_API_URL,
                json={
                    "api_key": TAVILY_API_KEY,
                    "query": query,
                    "max_results": 5,
                    "include_answer": False,
                }
            )
            response.raise_for_status()
            data = response.json()

            results = []
            for r in data.get("results", []):
                results.append({
                    "title": r.get("title", ""),
                    "url": r.get("url", ""),
                    "content": r.get("content", ""),
                })
            return {"results": results}

    except Exception as e:
        print(f"Tavily search error: {e}")
        return {"error": f"Search failed: {e}"}


def format_search_results(results: Dict[str, Any]) -> str:
    """Format search results into readable text for the model."""
    if "error" in results:
        return results["error"]

    items = results.get("results", [])
    if not items:
        return "No search results found."

    lines = ["Web search results:\n"]
    for i, item in enumerate(items, 1):
        lines.append(f"{i}. {item['title']}")
        lines.append(f"   {item['url']}")
        lines.append(f"   {item['content']}\n")

    return "\n".join(lines)
