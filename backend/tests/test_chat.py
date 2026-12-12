import unittest
import json
from unittest.mock import Mock

from fastapi.testclient import TestClient

from app import app
from chat.adapters.http import get_use_case
from chat.application import ModelBusy, ModelUnavailable, ReplyToConversation
from chat.domain import Message, Role


class ChatTests(unittest.TestCase):
    def setUp(self):
        async def fragments(messages):
            yield "Ho"
            yield "la"

        self.model = Mock()
        self.model.stream.side_effect = fragments
        app.dependency_overrides[get_use_case] = lambda: ReplyToConversation(self.model)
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
        async def interrupted(messages):
            yield "Ho"
            raise ModelUnavailable("interrumpido")

        self.model.stream.side_effect = interrupted
        response = self.client.post("/chat", json={"messages": [{"role": "user", "content": "Hola"}]},
                                    headers={"Accept": "application/x-ndjson"})
        self.assertEqual([json.loads(line) for line in response.iter_lines()],
                         [{"delta": "Ho"}, {"error": "unavailable"}])
