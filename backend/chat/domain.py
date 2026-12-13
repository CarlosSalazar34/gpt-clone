from dataclasses import dataclass
from enum import Enum


class Role(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


@dataclass(frozen=True)
class Message:
    role: Role
    content: str

    def __post_init__(self) -> None:
        if not self.content.strip():
            raise ValueError("El mensaje está vacío.")


@dataclass(frozen=True)
class ImageRequest:
    prompt: str


@dataclass(frozen=True)
class GeneratedImage:
    prompt: str
    jpeg_base64: str
