from pydantic import BaseModel
from typing import List

class RestaurantRequest(BaseModel):
    cuisine: str

class RestaurantOutput(BaseModel):
    restaurant_name: str
    menu_items: List[str]
    tagline: str
    theme: str
    location_suggestion: str

class AgentRequest(BaseModel):
    query: str