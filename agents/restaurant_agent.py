from typing import Any

from langchain_openai import ChatOpenAI
from langchain.tools import tool
from langchain.agents import create_agent

# 🔧 Tools
@tool
def generate_menu(cuisine: str) -> str:
    """Generate menu items for a cuisine"""
    return f"{cuisine} menu: Pasta, Pizza, Risotto"

@tool
def suggest_location(cuisine: str) -> str:
    """Suggest a good location for a restaurant"""
    return f"Best location for {cuisine}: city center or tourist area"

@tool
async def get_restaurants_from_db() -> str:
    """Fetch existing restaurant names from database"""
    try:
        from sqlalchemy import select
        from db.database import AsyncSessionLocal
        from db.models import Restaurant
    except ImportError:
        return "Database lookup is unavailable because SQLAlchemy is not installed in the current Python interpreter."
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Restaurant))
        data = result.scalars().all()

    return ", ".join(r.restaurant_name for r in data)
@tool
def generate_restaurant_data(cuisine: str) -> str:
    """Generate a full restaurant idea including name, menu, and theme"""
    
    from chains.resturant_chain import generate_restaurant_idea
    
    result = generate_restaurant_idea(cuisine)
    return result.model_dump_json()

import asyncio
import os
from dotenv import load_dotenv
from pydantic import SecretStr

load_dotenv()


openrouter_api_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("OPEN_ROUTER_API_KEY")
if not openrouter_api_key:
    raise ValueError(
        "OPENROUTER_API_KEY (or OPEN_ROUTER_API_KEY) is missing. Add it to your .env file."
    )

# 🤖 LLM
llm = ChatOpenAI(
    model="openai/gpt-5.4-nano",
    api_key=SecretStr(openrouter_api_key),
    base_url="https://openrouter.ai/api/v1",
    streaming=True,
    # Prevent OpenRouter from reserving an extremely large max_tokens (can trigger 402 credit errors).
    max_completion_tokens=1024,
    timeout=60,
    max_retries=2,
    default_headers={
        "HTTP-Referer": "https://yourapp.com",  # optional but recommended
        "X-Title": "My LangChain App",          # shows in OpenRouter dashboard
    }
)
# 🧠 Agent
tools = [
    generate_menu, 
    suggest_location,
    get_restaurants_from_db,
    generate_restaurant_data 
]

agent = create_agent(
    model=llm,
    tools=tools,
    system_prompt="You are a helpful restaurant concept assistant. Use tools when they help answer the user's request."
)

# 🚀 Async function (IMPORTANT)
async def run_agent(query: str) -> str:
    response = await agent.ainvoke({
        "messages": [
            {"role": "user", "content": query}
        ]
    })

    return response["messages"][-1].content


def _content_to_text(content: Any) -> str:
    if isinstance(content, str):
        return content

    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
                continue

            if isinstance(item, dict) and item.get("type") == "text":
                text_value = item.get("text")
                if isinstance(text_value, str):
                    parts.append(text_value)

        return "".join(parts)

    return ""


async def run_agent_stream(query: str):
    """Yield incremental assistant text chunks while the agent is running."""
    seen_text = ""

    async for state in agent.astream(
        {"messages": [{"role": "user", "content": query}]},
        stream_mode="values",
    ):
        messages = state.get("messages", [])
        if not messages:
            continue

        latest_message = messages[-1]
        latest_text = _content_to_text(getattr(latest_message, "content", ""))

        if not latest_text:
            continue

        if latest_text.startswith(seen_text):
            delta = latest_text[len(seen_text):]
        else:
            delta = latest_text

        if delta:
            seen_text = latest_text
            yield delta
