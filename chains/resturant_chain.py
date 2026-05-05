
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
import os
from pydantic import SecretStr
from langchain_core.prompts import PromptTemplate
from langchain_openai import ChatOpenAI
from langchain_core.output_parsers import StrOutputParser
from models.schema import RestaurantOutput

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

prompt = PromptTemplate.from_template(
    """
Generate a restaurant idea.

Cuisine: {cuisine}

Return:
- restaurant_name
- menu_items (list of 5 items)
- tagline
- theme
- location_suggestion
"""
)

chain = prompt | llm.with_structured_output(RestaurantOutput)

def generate_restaurant_idea(cuisine: str) -> RestaurantOutput:
    return RestaurantOutput.model_validate(chain.invoke({"cuisine": cuisine}))