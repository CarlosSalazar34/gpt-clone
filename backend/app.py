from contextlib import asynccontextmanager
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import AsyncOpenAI

from chat.adapters.http import router
from chat.adapters.openai_model import OpenAIChatModel
from chat.application import ReplyToConversation


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_dotenv(Path(__file__).with_name(".env"))
    api_key = os.getenv("API_KEY") or os.getenv("OPENAI_API_KEY")
    client = AsyncOpenAI(api_key=api_key, timeout=40, max_retries=0) if api_key else None
    app.state.reply_to_conversation = (
        ReplyToConversation(OpenAIChatModel(client, "gpt-4o-mini")) if client else None
    )
    try:
        yield
    finally:
        if client:
            await client.close()


app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)
