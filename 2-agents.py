from langchain.tools import tool

@tool
def generate_restaurant_menu(cuisine: str) -> str:
    """
    Generate a restaurant menu based on the given cuisine.
    """
    return f"{cuisine} menu: 1. Dish 1\n2. Dish 2\n3. Dish 3\n4. Dish 4\n5. Dish 5"

@tool
def suggest_restaurant_location(cuisine: str) -> str:
    """
    Suggest a location for a restaurant based on the given cuisine.
    """
    return f"Suggested location for {cuisine} restaurant: Downtown"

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

from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
import os
import asyncio
from dotenv import load_dotenv
from pydantic import SecretStr

load_dotenv()


openrouter_api_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("OPEN_ROUTER_API_KEY")
if not openrouter_api_key:
    raise ValueError(
        "OPENROUTER_API_KEY (or OPEN_ROUTER_API_KEY) is missing. Add it to your .env file."
    )

llm = ChatOpenAI(
    model="openai/gpt-5.4-nano",
    api_key=SecretStr(openrouter_api_key),
    base_url="https://openrouter.ai/api/v1",
    # Prevent OpenRouter from reserving an extremely large max_tokens (can trigger 402 credit errors).
    max_completion_tokens=1024,
    timeout=60,
    max_retries=2,
    default_headers={
        "HTTP-Referer": "https://yourapp.com",  # optional but recommended
        "X-Title": "My LangChain App",          # shows in OpenRouter dashboard
    }
)

tools = [generate_restaurant_menu, suggest_restaurant_location, get_restaurants_from_db]
agent = create_agent(
    model=llm,
    tools=tools,
    system_prompt="You are a helpful restaurant concept assistant. Use tools when they help you answer the user's request.",
)

async def main() -> None:
    response = await agent.ainvoke({
        "messages": [
            {
                "role": "user",
                "content": "I want to open an Italian restaurant. What should I name it and what should be on the menu?",
            }
        ]
    })
    print(response["messages"][-1].content)


if __name__ == "__main__":
    asyncio.run(main())