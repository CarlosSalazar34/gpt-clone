from collections.abc import AsyncGenerator, Sequence
from typing import Protocol

from .domain import Message, Role


class ModelUnavailable(Exception):
    """The model could not produce a complete response."""


class ModelBusy(ModelUnavailable):
    """The upstream provider limited requests."""


class ChatModel(Protocol):
    def stream(self, messages: Sequence[Message]) -> AsyncGenerator[str, None]: ...


class ReplyToConversation:
    def __init__(self, model: ChatModel) -> None:
        self.model = model

    def stream(self, messages: Sequence[Message]) -> AsyncGenerator[str, None]:
        if not messages:
            raise ValueError("La conversación necesita un mensaje.")
        if not any(message.role == Role.SYSTEM for message in messages):
            instruction = Message(Role.SYSTEM, "Eres un asistente de inteligencia artificial")
            messages = (instruction, *messages)
        return self.model.stream(messages)
