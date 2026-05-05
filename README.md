# AI Restaurant Concept Generator

A full-stack AI project that generates restaurant concepts from a cuisine or natural-language prompt. The backend uses FastAPI, LangChain, OpenRouter-hosted LLMs, and SQLAlchemy async persistence. The frontend is a React + Vite chat interface that displays AI responses and restaurant concept cards.

## Features

- Generate restaurant names, menu ideas, themes, taglines, and location suggestions.
- Use a LangChain agent with tools for menu generation, database lookup, and structured restaurant creation.
- Store generated restaurant ideas in a database for later retrieval.
- Stream assistant responses over Server-Sent Events.
- Provide a modern React frontend with chat history and Markdown rendering.

## Tech Stack

- Backend: FastAPI, Python, SQLAlchemy, Alembic
- AI: LangChain, LangChain OpenAI, OpenRouter API
- Frontend: React, Vite, React Markdown, remark-gfm
- Database: Async SQLAlchemy setup

## Project Structure

- `main.py` - FastAPI application and API routes
- `agents/` - LangChain agent logic
- `chains/` - Structured restaurant generation chain
- `db/` - Database engine, dependencies, and models
- `models/` - Pydantic request/response schemas
- `frontend/` - React/Vite frontend

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name
```

### 2. Configure environment variables

Create a `.env` file in the project root with values like these:

```env
DATABASE_URL=sqlite+aiosqlite:///./app.db
OPENROUTER_API_KEY=your_openrouter_api_key
```

### 3. Install backend dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the backend

```bash
uvicorn main:app --reload
```

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

- `POST /generate-restaurant` - Generate and store a restaurant concept
- `GET /restaurants` - List stored restaurants with optional name filtering
- `POST /agent` - Chat endpoint for the restaurant assistant
- `POST /agent/stream` - Streaming chat endpoint using SSE

## CV Summary

Built a full-stack AI restaurant concept generator that combines FastAPI, LangChain, OpenRouter, and React to produce structured restaurant ideas from user prompts. Implemented async database persistence, tool-enabled agent workflows, structured output validation, and streaming responses for a responsive conversational experience.