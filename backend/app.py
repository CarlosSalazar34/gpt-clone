from contextlib import asynccontextmanager
import os
from pathlib import Path
from typing import get_args

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import AsyncOpenAI

from chat.adapters.http import ChatModelId, router
from chat.adapters.openai_model import OpenAIChatModel, OpenAIImageModel
from chat.application import ReplyToConversation


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_dotenv(Path(__file__).with_name(".env"))
    api_key = os.getenv("API_KEY") or os.getenv("OPENAI_API_KEY")
    client = AsyncOpenAI(api_key=api_key, timeout=40, max_retries=0) if api_key else None
    app.state.chat_models = {}
    if client:
        images = OpenAIImageModel(client, os.getenv("OPENAI_IMAGE_MODEL", "gpt-image-2.5-flare"))
        app.state.chat_models = {
            name: ReplyToConversation(OpenAIChatModel(client, name), images) for name in get_args(ChatModelId)
        }
    try:
        yield
    finally:
        if client:
            await client.close()


app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)
