import json
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select


from models.schema import RestaurantRequest, RestaurantOutput
from chains.resturant_chain import generate_restaurant_idea
from db.models import Restaurant
from db.deps import get_db

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/generate-restaurant")
async def generate_restaurant(data: RestaurantRequest, db: AsyncSession = Depends(get_db)):
    try:
        result: RestaurantOutput = generate_restaurant_idea(data.cuisine)
        new_restaurant = Restaurant(
            restaurant_name=result.restaurant_name,
            menu_items=result.menu_items,
            tagline=result.tagline,
            theme=result.theme,
            location_suggestion=result.location_suggestion
        )
        db.add(new_restaurant)
        await db.commit()
        await db.refresh(new_restaurant)

        return result.model_dump()
    
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail="Internal Server Error: " + str(e))

@app.get("/restaurants")
async def get_restaurants(
    skip: int = 0,
    limit: int = 10,
    name: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    query = select(Restaurant)

    if name:
        query = query.where(Restaurant.restaurant_name.ilike(f"%{name}%"))

    query = query.offset(skip).limit(limit)

    result = await db.execute(query)
    restaurants = result.scalars().all()

    return restaurants


from models.schema import AgentRequest
from agents.restaurant_agent import run_agent, run_agent_stream

@app.post("/agent")
async def agent_endpoint(request: AgentRequest):
    try:
        response = await run_agent(request.query)
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal Server Error: " + str(e))


@app.post("/agent/stream")
async def agent_stream_endpoint(request: AgentRequest):
    async def event_generator():
        try:
            async for chunk in run_agent_stream(request.query):
                payload = json.dumps({"chunk": chunk}, ensure_ascii=False)
                yield f"data: {payload}\n\n"

            yield "data: [DONE]\n\n"
        except Exception as e:
            payload = json.dumps({"error": str(e)}, ensure_ascii=False)
            yield f"event: error\ndata: {payload}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )