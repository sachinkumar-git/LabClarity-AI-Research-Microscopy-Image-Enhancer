"""Security regression tests: decompression bombs, body limits, internal auth, weight integrity."""
import hashlib
import io
from dataclasses import replace

import numpy as np
import pytest
import tifffile
from fastapi.testclient import TestClient

from app.core.config import load_settings
from app.core.errors import ImageTooLargeError, InvalidImageError
from app.main import create_app
from app.models.catalog import ModelSpec
from app.models.registry import ModelRegistry
from app.processing.image_io import decode_image


def tiff(arr, **kwargs) -> bytes:
    buffer = io.BytesIO()
    tifffile.imwrite(buffer, arr, compression="zlib", **kwargs)
    return buffer.getvalue()


def test_volumetric_tiff_bomb_is_rejected_before_decoding():
    # 64x64 per plane passes a width x height check, but ImageDepth=512 multiplies the decode.
    bomb = tiff(np.zeros((512, 64, 64), dtype=np.uint8), volumetric=True)
    assert len(bomb) < 64 * 1024, "tiny upload"
    with pytest.raises(InvalidImageError, match="ImageDepth"):
        decode_image(bomb, max_pixels=10_000)


def test_excess_samples_per_pixel_are_rejected():
    data = tiff(np.zeros((32, 32, 16), dtype=np.uint8), photometric="minisblack", planarconfig="contig")
    with pytest.raises(InvalidImageError, match="samples per pixel"):
        decode_image(data, max_pixels=10_000)


def test_decoded_byte_budget_counts_sample_width():
    data = tiff(np.zeros((40, 40, 3), dtype=np.float64), photometric="rgb")
    with pytest.raises(ImageTooLargeError, match="bytes"):
        decode_image(data, max_pixels=10_000, max_bytes=20_000)  # 40*40*3*8 = 38,400 bytes
    assert decode_image(data, max_pixels=10_000, max_bytes=40_000).width == 40


def test_api_rejects_tiff_bomb_with_4xx(client):
    bomb = tiff(np.zeros((256, 64, 64), dtype=np.uint16), volumetric=True)
    res = client.post("/v1/analyze", files={"image": ("bomb.tif", bomb)})
    assert res.status_code == 400 and res.json()["error"]["code"] == "INVALID_IMAGE"


def test_oversized_body_is_rejected_by_content_length(client, settings):
    big = b"x" * (settings.max_request_bytes + 1)
    res = client.post("/v1/pipeline/validate", content=big, headers={"Content-Type": "application/json"})
    assert res.status_code == 413 and res.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"


def test_oversized_chunked_body_is_rejected_while_streaming(client, settings):
    def chunks():
        for _ in range(settings.max_request_bytes // 65536 + 2):
            yield b"x" * 65536

    res = client.post("/v1/pipeline/validate", content=chunks(), headers={"Content-Type": "application/json"})
    assert res.status_code == 413


def test_empty_token_refused_outside_development(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "staging")
    monkeypatch.setenv("AI_SERVICE_TOKEN", "")
    with pytest.raises(ValueError, match="AI_SERVICE_TOKEN"):
        load_settings()


def test_empty_token_never_disables_auth_outside_local(settings):
    staging = replace(settings, environment="staging", internal_token="")
    with TestClient(create_app(staging)) as anonymous:
        assert anonymous.get("/v1/models").status_code == 401


def test_health_reveals_no_runtime_details(settings):
    with TestClient(create_app(settings)) as anonymous:
        assert anonymous.get("/health").json()["data"] == {"status": "ok"}


def _registry(tmp_path, content: bytes, expected: str) -> tuple[ModelRegistry, ModelSpec]:
    (tmp_path / "w.pth").write_bytes(content)
    spec = ModelSpec(id="fake-ai", name="Fake", description="", kind="ai", task="super_resolution",
                     weights_file="w.pth", weights_sha256=expected)
    return ModelRegistry(tmp_path, ml_available=True, specs=(spec,)), spec


def test_weights_with_wrong_checksum_are_refused(tmp_path):
    registry, spec = _registry(tmp_path, b"tampered pickle", "0" * 64)
    assert "checksum" in registry.unavailable_reason(spec)
    assert registry.is_available("fake-ai") is False


def test_weights_with_pinned_checksum_are_accepted(tmp_path):
    content = b"genuine weights"
    registry, spec = _registry(tmp_path, content, hashlib.sha256(content).hexdigest())
    assert registry.unavailable_reason(spec) is None


def test_every_ai_model_pins_a_weights_checksum():
    from app.models.catalog import MODEL_SPECS

    for spec in MODEL_SPECS:
        if spec.kind == "ai":
            assert spec.weights_sha256 and len(spec.weights_sha256) == 64, spec.id
