import unittest
import json
from unittest.mock import AsyncMock, Mock

from fastapi.testclient import TestClient

from app import app
from chat.adapters.http import get_use_cases
from chat.adapters.openai_model import OpenAIChatModel
from chat.application import ImageRejected, ModelBusy, ModelUnavailable, ReplyToConversation
from chat.domain import ImageRequest, Message, Role


class ChatTests(unittest.TestCase):
    def setUp(self):
        async def fragments(messages, *, allow_images):
            yield "Ho"
            yield "la"

        self.model = Mock()
        self.model.stream.side_effect = fragments
        self.images = AsyncMock()
        self.images.generate.return_value = "jpeg-data"
        self.other_model = Mock()
        self.other_model.stream.side_effect = fragments
        app.dependency_overrides[get_use_cases] = lambda: {
            "gpt-4o-mini": ReplyToConversation(self.model, self.images),
            "gpt-5.5": ReplyToConversation(self.other_model, self.images),
        }
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def send(self, messages):
        return self.client.post("/chat", json={"messages": messages})

    def test_mobile_contract_and_history(self):
        messages = [{"role": "user", "content": "Hola"}, {"role": "assistant", "content": "Hola"},
                    {"role": "user", "content": "Sigue"}]
        self.assertEqual(self.send(messages).json(), {"response": "Hola"})
        history = self.model.stream.call_args.args[0]
        self.assertEqual(history[0].role, Role.SYSTEM)
        self.assertEqual(list(history[1:]), [Message(Role(item["role"]), item["content"]) for item in messages])

    def test_existing_system_message_is_preserved(self):
        self.send([{"role": "system", "content": "Sé breve."}, {"role": "user", "content": "Hola"}])
        self.assertEqual(len(self.model.stream.call_args.args[0]), 2)

    def test_selected_model_applies_only_to_that_request(self):
        messages = [{"role": "user", "content": "Hola"}]
        result = self.client.post("/chat", json={"model": "gpt-5.5", "mode": "auto", "messages": messages})
        self.assertEqual(result.json(), {"response": "Hola"})
        self.assertTrue(self.other_model.stream.call_args.kwargs["allow_images"])
        self.model.stream.assert_not_called()
        self.send(messages)
        self.model.stream.assert_called_once()
        self.other_model.stream.assert_called_once()

    def test_unknown_model_is_rejected_before_streaming(self):
        response = self.client.post("/chat", json={"model": "unknown", "messages": [{"role": "user", "content": "Hola"}]},
                                    headers={"Accept": "application/x-ndjson"})
        self.assertEqual(response.status_code, 422)
        self.model.stream.assert_not_called()
        self.other_model.stream.assert_not_called()

    def test_invalid_conversation_does_not_call_provider(self):
        for messages in ([], [{"role": "user", "content": " "}], [{"role": "invalid", "content": "Hola"}]):
            self.assertEqual(self.send(messages).status_code, 422)
        self.model.stream.assert_not_called()

    def test_provider_failures_have_distinct_status_codes(self):
        for error, status in ((ModelBusy(), 429), (ModelUnavailable(), 502)):
            self.model.stream.side_effect = error
            self.assertEqual(self.send([{"role": "user", "content": "Hola"}]).status_code, status)

    def test_streaming_returns_ordered_fragments_and_completion(self):
        result = self.client.post("/chat", json={"messages": [{"role": "user", "content": "Hola"}]},
                                  headers={"Accept": "application/x-ndjson"})
        self.assertEqual([json.loads(line) for line in result.iter_lines()],
                         [{"delta": "Ho"}, {"delta": "la"}, {"done": True}])

    def test_interrupted_stream_never_reports_completion(self):
        async def interrupted(messages, *, allow_images):
            yield "Ho"
            raise ModelUnavailable("interrumpido")

        self.model.stream.side_effect = interrupted
        response = self.client.post("/chat", json={"messages": [{"role": "user", "content": "Hola"}]},
                                    headers={"Accept": "application/x-ndjson"})
        self.assertEqual([json.loads(line) for line in response.iter_lines()],
                         [{"delta": "Ho"}, {"error": "unavailable"}])

    def image_events(self, mode):
        response = self.client.post("/chat", json={
            "mode": mode,
            "messages": [{"role": "user", "content": "Un faro azul"}],
        }, headers={"Accept": "application/x-ndjson"})
        self.assertEqual(response.status_code, 200)
        return [json.loads(line) for line in response.iter_lines()]

    def test_explicit_image_bypasses_text_model(self):
        self.assertEqual(self.image_events("image"), [
            {"status": "generating_image"}, {"image": "jpeg-data", "prompt": "Un faro azul"}, {"done": True},
        ])
        self.model.stream.assert_not_called()
        self.images.generate.assert_awaited_once_with("Un faro azul")

    def test_auto_mode_uses_contextual_image_prompt(self):
        async def tool_request(messages, *, allow_images):
            self.assertTrue(allow_images)
            yield ImageRequest("Un faro azul en acuarela")

        self.model.stream.side_effect = tool_request
        self.assertEqual(self.image_events("auto")[1]["image"], "jpeg-data")
        self.images.generate.assert_awaited_once_with("Un faro azul en acuarela")

    def test_normal_reply_does_not_generate_an_image(self):
        self.assertEqual(self.image_events("auto"), [{"delta": "Ho"}, {"delta": "la"}, {"done": True}])
        self.images.generate.assert_not_awaited()

    def test_rejected_image_never_reports_completion(self):
        self.images.generate.side_effect = ImageRejected()
        self.assertEqual(self.image_events("image"), [{"status": "generating_image"}, {"error": "image_rejected"}])

    def test_invalid_image_prompt_is_rejected_before_streaming(self):
        for role, content in (("assistant", "Un faro"), ("user", "   ")):
            response = self.client.post("/chat", json={
                "mode": "image", "messages": [{"role": role, "content": content}],
            }, headers={"Accept": "application/x-ndjson"})
            self.assertEqual(response.status_code, 422)
        self.images.generate.assert_not_awaited()


class ImageToolTests(unittest.IsolatedAsyncioTestCase):
    async def test_tool_arguments_split_across_chunks(self):
        def chunk(name, arguments, reason=None):
            function = Mock(arguments=arguments)
            function.name = name
            delta = Mock(content=None, tool_calls=[Mock(index=0, function=function)])
            return Mock(choices=[Mock(delta=delta, finish_reason=reason)])

        upstream = AsyncMock()
        upstream.__aiter__.return_value = [
            chunk("generate_image", '{"prompt": "El '),
            chunk(None, 'Ávila"}', "tool_calls"),
        ]
        client = Mock()
        client.chat.completions.create = AsyncMock(return_value=upstream)
        model = OpenAIChatModel(client, "gpt-4o-mini")
        request = [Message(Role.USER, "Dibuja el Ávila")]
        events = [event async for event in model.stream(request, allow_images=True)]
        self.assertEqual(events, [ImageRequest("El Ávila")])
