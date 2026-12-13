from collections.abc import AsyncGenerator, Sequence
import json

from httpx import HTTPError
from openai import APIError, AsyncOpenAI, BadRequestError, RateLimitError

from ..application import ImageRejected, ModelBusy, ModelUnavailable
from ..domain import ImageRequest, Message


IMAGE_TOOL = {
    "type": "function",
    "function": {
        "name": "generate_image",
        "description": (
            "Generate one image only when the user asks you to create a picture, drawing, "
            "illustration, logo or other visual. Do not call for questions about images, "
            "prompt writing, descriptions, or when the user requests text. "
            "Supply a standalone visual prompt in the user's language, resolving references "
            "using the conversation. This creates a new image, not an edit of an existing file."
        ),
        "parameters": {
            "type": "object",
            "properties": {"prompt": {"type": "string"}},
            "required": ["prompt"],
            "additionalProperties": False,
        },
        "strict": True,
    },
}


class OpenAIChatModel:
    def __init__(self, client: AsyncOpenAI, model: str) -> None:
        self.client = client
        self.model = model

    async def stream(self, messages: Sequence[Message], *, allow_images: bool) -> AsyncGenerator[str | ImageRequest, None]:
        has_text = False
        finish_reason = None
        arguments = []
        options = {"tools": [IMAGE_TOOL], "parallel_tool_calls": False} if allow_images else {}
        try:
            upstream = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": message.role.value, "content": message.content} for message in messages],
                store=False,
                stream=True,
                **options,
            )
            async with upstream:
                async for chunk in upstream:
                    if not chunk.choices:
                        continue
                    choice = chunk.choices[0]
                    for call in choice.delta.tool_calls or ():
                        if not allow_images or call.index != 0 or not call.function:
                            raise ModelUnavailable("La petición de imagen no es válida.")
                        if call.function.name and call.function.name != "generate_image":
                            raise ModelUnavailable("Herramienta desconocida.")
                        arguments.append(call.function.arguments or "")
                    if choice.delta.content:
                        has_text = True
                        yield choice.delta.content
                    if choice.finish_reason:
                        finish_reason = choice.finish_reason
        except RateLimitError:
            raise ModelBusy("El servicio ha alcanzado su límite de uso.") from None
        except (APIError, HTTPError):
            raise ModelUnavailable("No se pudo consultar el modelo.") from None

        if finish_reason == "tool_calls" and arguments:
            try:
                payload = json.loads("".join(arguments))
            except json.JSONDecodeError:
                raise ModelUnavailable("La petición de imagen se interrumpió.") from None
            prompt = payload.get("prompt") if isinstance(payload, dict) else None
            if not isinstance(prompt, str) or not prompt.strip():
                raise ModelUnavailable("Falta la descripción de la imagen.")
            yield ImageRequest(prompt.strip())
        elif not has_text or not finish_reason or arguments:
            raise ModelUnavailable("La respuesta se interrumpió.")


class OpenAIImageModel:
    def __init__(self, client: AsyncOpenAI, model: str) -> None:
        self.client = client
        self.model = model

    async def generate(self, prompt: str) -> str:
        try:
            result = await self.client.images.generate(
                model=self.model,
                prompt=prompt,
                size="1024x1024",
                quality="medium",
                output_format="jpeg",
                n=1,
                timeout=180,
            )
        except RateLimitError:
            raise ModelBusy("El servicio ha alcanzado su límite de uso.") from None
        except BadRequestError:
            raise ImageRejected("Prueba con otra descripción.") from None
        except (APIError, HTTPError):
            raise ModelUnavailable("No se pudo generar la imagen.") from None

        if not result.data or not result.data[0].b64_json:
            raise ModelUnavailable("El modelo no devolvió una imagen.")
        return result.data[0].b64_json
