import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from google.genai.types import Model


@pytest.fixture
def gemini_service(test_env, monkeypatch):
    monkeypatch.setenv("GOOGLE_API_KEY", "test-key")
    with patch("google.cloud.firestore.Client"):
        from services.gemini_service import GeminiService

    service = GeminiService.__new__(GeminiService)
    service.client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(list=AsyncMock())))
    return service


def test_model_catalog_skips_entries_without_supported_actions(gemini_service):
    async def catalog():
        yield Model(name="models/incomplete-entry")
        yield Model(name="models/text-embedding", supported_actions=["embedContent"])
        yield Model(name="models/gemini-3-flash", supported_actions=["generateContent"])

    gemini_service.client.aio.models.list.return_value = catalog()

    models = asyncio.run(gemini_service.get_available_models())

    assert models == [{
        "id": "models/gemini-3-flash",
        "name": "Gemini 3 Flash",
        "description": "Google Gemini 3 Flash model",
    }]


def test_model_catalog_surfaces_upstream_failure(gemini_service):
    gemini_service.client.aio.models.list.side_effect = RuntimeError("Upstream unavailable")

    with pytest.raises(RuntimeError, match="Upstream unavailable"):
        asyncio.run(gemini_service.get_available_models())
