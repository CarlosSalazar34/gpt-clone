from collections.abc import AsyncGenerator, AsyncIterator
from contextlib import aclosing
import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from ..application import ImageRejected, ModelBusy, ModelUnavailable, ReplyEvent, ReplyMode, ReplyToConversation
from ..domain import GeneratedImage, ImageRequest, Message, Role


class ChatMessage(BaseModel):
    role: Role
    content: str


ChatModelId = Literal["gpt-4o-mini", "gpt-4.1", "gpt-5.4-mini", "gpt-5.5"]


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1)
    mode: ReplyMode = "text"
    model: ChatModelId = "gpt-4o-mini"


class ChatResponse(BaseModel):
    response: str
    image: str | None = None


def get_use_cases(request: Request) -> dict[ChatModelId, ReplyToConversation]:
    models = request.app.state.chat_models
    if not models:
        raise HTTPException(503, "El servicio de chat no está configurado.")
    return models


router = APIRouter()


@router.get("/")
async def health() -> dict[str, str]:
    return {"message": "Hello World"}


async def events(reply: AsyncGenerator[ReplyEvent, None]) -> AsyncIterator[str]:
    try:
        async with aclosing(reply):
            async for fragment in reply:
                if isinstance(fragment, ImageRequest):
                    yield json.dumps({"status": "generating_image"}) + "\n"
                elif isinstance(fragment, GeneratedImage):
                    yield json.dumps({"image": fragment.jpeg_base64, "prompt": fragment.prompt}) + "\n"
                else:
                    yield json.dumps({"delta": fragment}) + "\n"
    except ImageRejected:
        yield json.dumps({"error": "image_rejected"}) + "\n"
    except ModelBusy:
        yield json.dumps({"error": "rate_limit"}) + "\n"
    except ModelUnavailable:
        yield json.dumps({"error": "unavailable"}) + "\n"
    else:
        yield json.dumps({"done": True}) + "\n"


@router.post("/chat", response_model=ChatResponse, response_model_exclude_none=True)
async def chat(payload: ChatRequest, request: Request,
               models: dict[ChatModelId, ReplyToConversation] = Depends(get_use_cases)):
    try:
        messages = [Message(item.role, item.content) for item in payload.messages]
        if payload.mode == "image" and messages[-1].role != Role.USER:
            raise ValueError("Falta la descripción de la imagen.")
        reply = models[payload.model].stream(messages, payload.mode)
        if "application/x-ndjson" in request.headers.get("accept", ""):
            return StreamingResponse(events(reply), media_type="application/x-ndjson",
                                     headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})
        parts = []
        async with aclosing(reply):
            async for part in reply:
                if isinstance(part, GeneratedImage):
                    return ChatResponse(response=part.prompt, image=part.jpeg_base64)
                if isinstance(part, str):
                    parts.append(part)
        return ChatResponse(response="".join(parts))
    except ImageRejected as error:
        raise HTTPException(400, str(error)) from None
    except ValueError as error:
        raise HTTPException(422, str(error)) from None
    except ModelBusy as error:
        raise HTTPException(429, str(error)) from None
    except ModelUnavailable as error:
        raise HTTPException(502, str(error)) from None
