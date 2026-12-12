from collections.abc import AsyncGenerator, AsyncIterator
from contextlib import aclosing
import json

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from ..application import ModelBusy, ModelUnavailable, ReplyToConversation
from ..domain import Message, Role


class ChatMessage(BaseModel):
    role: Role
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1)


class ChatResponse(BaseModel):
    response: str


def get_use_case(request: Request) -> ReplyToConversation:
    use_case = request.app.state.reply_to_conversation
    if use_case is None:
        raise HTTPException(503, "El servicio de chat no está configurado.")
    return use_case


router = APIRouter()


@router.get("/")
async def health() -> dict[str, str]:
    return {"message": "Hello World"}


async def events(reply: AsyncGenerator[str, None]) -> AsyncIterator[str]:
    try:
        async with aclosing(reply):
            async for fragment in reply:
                yield json.dumps({"delta": fragment}) + "\n"
    except ModelBusy:
        yield json.dumps({"error": "rate_limit"}) + "\n"
    except ModelUnavailable:
        yield json.dumps({"error": "unavailable"}) + "\n"
    else:
        yield json.dumps({"done": True}) + "\n"


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest, request: Request, use_case: ReplyToConversation = Depends(get_use_case)):
    try:
        messages = [Message(item.role, item.content) for item in payload.messages]
        reply = use_case.stream(messages)
        if "application/x-ndjson" in request.headers.get("accept", ""):
            return StreamingResponse(events(reply), media_type="application/x-ndjson",
                                     headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})
        async with aclosing(reply):
            return ChatResponse(response="".join([part async for part in reply]))
    except ValueError as error:
        raise HTTPException(422, str(error)) from None
    except ModelBusy as error:
        raise HTTPException(429, str(error)) from None
    except ModelUnavailable as error:
        raise HTTPException(502, str(error)) from None
