# Multi-Agent AI Planner

This project is a multi-agent AI planning system built using FastAPI, LLMs, and Retrieval-Augmented Generation (RAG).

## Features
- Multi-agent architecture (Researcher, Planner, Reviewer)
- Orchestrator-based agent coordination
- RAG using vector database for grounded responses
- LLM abstraction (OpenAI / Gemini)
- Clean, modular backend architecture
- FastAPI-based REST APIs

## Tech Stack
- Python
- FastAPI
- Large Language Models (LLMs)
- Vector Database
- Retrieval Augmented Generation (RAG)
- Pydantic

## Architecture Overview
User Request → API → Orchestrator → Agents → LLM + RAG → Response

## How to Run
```bash
cd backend
uvicorn app.main:app --reload
