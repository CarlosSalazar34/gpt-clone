from collections.abc import AsyncGenerator, Sequence
from httpx import HTTPError
from openai import APIError, AsyncOpenAI, RateLimitError

from ..application import ModelBusy, ModelUnavailable
from ..domain import Message


class OpenAIChatModel:
    def __init__(self, client: AsyncOpenAI, model: str) -> None:
        self.client = client
        self.model = model

    async def stream(self, messages: Sequence[Message]) -> AsyncGenerator[str, None]:
        has_text = False
        finished = False
        try:
            upstream = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": message.role.value, "content": message.content} for message in messages],
                store=False,
                stream=True,
            )
            async with upstream:
                async for chunk in upstream:
                    if not chunk.choices:
                        continue
                    choice = chunk.choices[0]
                    if choice.delta.content:
                        has_text = True
                        yield choice.delta.content
                    if choice.finish_reason:
                        finished = True
        except RateLimitError:
            raise ModelBusy("El servicio ha alcanzado su límite de uso.") from None
        except (APIError, HTTPError):
            raise ModelUnavailable("No se pudo consultar el modelo.") from None

        if not has_text or not finished:
            raise ModelUnavailable("La respuesta se interrumpió.")
