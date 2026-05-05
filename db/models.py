from sqlalchemy import Column, Integer, String, JSON
from db.database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, index=True)
    restaurant_name = Column(String)
    menu_items = Column(JSON)
    tagline = Column(String)
    theme = Column(String)
    location_suggestion = Column(String)