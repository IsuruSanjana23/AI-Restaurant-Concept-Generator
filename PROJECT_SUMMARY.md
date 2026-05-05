# AI Restaurant Concept Generator

## Project Summary
Built a full-stack AI application that generates restaurant concepts from user prompts, including names, menu ideas, themes, taglines, and location suggestions. The system combines a FastAPI backend, LangChain agent tooling, OpenRouter-hosted LLM inference, a React/Vite frontend chat interface, and asynchronous database persistence.

## What The Project Does
- Accepts cuisine or natural-language prompts from users.
- Generates structured restaurant ideas using an LLM chain with schema validation.
- Supports conversational agent responses through both standard and streaming endpoints.
- Persists generated restaurant concepts in a SQL database via SQLAlchemy async sessions.
- Exposes searchable restaurant history endpoints for retrieval and reuse.
- Provides an interactive frontend with chat history, prompt suggestions, and Markdown-rendered assistant output.

## Core Features
- **LangChain Agent Integration**: Tool-enabled agent with custom tools for menu generation, location suggestion, DB lookups, and structured idea generation.
- **Structured Output Generation**: Pydantic schema-enforced restaurant output for reliable downstream use.
- **Real-Time Streaming**: Server-Sent Events (SSE) endpoint for incremental assistant response delivery.
- **Async API + DB Layer**: FastAPI + SQLAlchemy async architecture for non-blocking request handling.
- **Persistence Layer**: Restaurant records stored and queryable with pagination and name filtering.
- **Frontend UX**: Responsive React interface with multi-conversation support and localStorage persistence.

## Technical Stack
- **Backend**: Python, FastAPI, LangChain, LangChain OpenAI integration
- **LLM Gateway**: OpenRouter API
- **Data Validation**: Pydantic
- **Database**: SQLAlchemy (async), Alembic (migration scaffolding)
- **Frontend**: React 18, Vite, React Markdown, remark-gfm
- **Protocols**: REST + SSE streaming

## API Endpoints Implemented
- `POST /generate-restaurant` - Generate and store structured restaurant ideas
- `GET /restaurants` - Retrieve stored restaurants with pagination and name filtering
- `POST /agent` - Single-response conversational agent interaction
- `POST /agent/stream` - Streaming conversational interaction via SSE

## CV-Ready Highlights
- Designed and implemented an end-to-end AI product from backend orchestration to frontend delivery.
- Integrated tool-using LLM agents to combine generation logic with live database context.
- Implemented structured-output AI workflows to improve response reliability and app safety.
- Built streaming AI response infrastructure for improved perceived responsiveness and UX.
- Applied async-first backend patterns to support scalable, non-blocking API operations.

## Suggested Resume Entry
**AI Restaurant Concept Generator | Personal Project**  
Developed a full-stack AI application using FastAPI, LangChain, OpenRouter, and React/Vite to generate and stream restaurant concepts from natural-language prompts. Implemented tool-enabled agent workflows, schema-validated structured outputs, async SQLAlchemy persistence, and searchable API endpoints, delivering a responsive conversational UX with real-time updates and conversation history.
