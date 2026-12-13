from collections.abc import AsyncGenerator, Sequence
from typing import Literal, Protocol

from .domain import GeneratedImage, ImageRequest, Message, Role

ReplyMode = Literal["text", "auto", "image"]
ReplyEvent = str | ImageRequest | GeneratedImage


class ModelUnavailable(Exception):
    """The model could not produce a complete response."""


class ModelBusy(ModelUnavailable):
    """The upstream provider limited requests."""


class ImageRejected(ModelUnavailable):
    """The provider rejected the image description."""


class ChatModel(Protocol):
    def stream(self, messages: Sequence[Message], *, allow_images: bool) -> AsyncGenerator[str | ImageRequest, None]: ...


class ImageModel(Protocol):
    async def generate(self, prompt: str) -> str: ...


class ReplyToConversation:
    def __init__(self, model: ChatModel, images: ImageModel | None = None) -> None:
        self.model = model
        self.images = images

    async def stream(self, messages: Sequence[Message], mode: ReplyMode = "text") -> AsyncGenerator[ReplyEvent, None]:
        if not messages:
            raise ValueError("La conversación necesita un mensaje.")
        if mode == "image":
            if messages[-1].role != Role.USER:
                raise ValueError("Falta la descripción de la imagen.")
            request = ImageRequest(messages[-1].content.strip())
        else:
            request = None
            async for item in self._conversation(messages, mode == "auto"):
                if isinstance(item, ImageRequest):
                    request = item
                else:
                    yield item
            if request is None:
                return

        if not self.images:
            raise ModelUnavailable("El servicio de imágenes no está configurado.")
        yield request
        yield GeneratedImage(request.prompt, await self.images.generate(request.prompt))

    def _conversation(self, messages: Sequence[Message], allow_images: bool) -> AsyncGenerator[str | ImageRequest, None]:
        if not any(message.role == Role.SYSTEM for message in messages):
            instruction = Message(Role.SYSTEM, "Eres un asistente de inteligencia artificial")
            messages = (instruction, *messages)
        return self.model.stream(messages, allow_images=allow_images)
