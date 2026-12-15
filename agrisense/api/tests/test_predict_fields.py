import io
import pytest
from PIL import Image
from starlette.datastructures import Headers, UploadFile
from agrisense.api.routers.predict import predict_crop_disease
from agrisense.api.schemas import InferenceStatus


def _create_small_valid_image() -> bytes:
    img = Image.new("RGB", (32, 32), color="green")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _resolve_coro(coro):
    """Executes a coroutine that does not yield pending I/O directly without event loop."""
    try:
        coro.send(None)
    except StopIteration as e:
        return e.value
    raise RuntimeError("Coroutine did not complete synchronously")


def test_predict_endpoint_image_and_file_fields():
    img_bytes = _create_small_valid_image()

    # 1. Post using field name "image"
    upload_image = UploadFile(
        file=io.BytesIO(img_bytes),
        filename="test_leaf.jpg",
        headers=Headers({"content-type": "image/jpeg"}),
    )
    res_image = _resolve_coro(predict_crop_disease(image=upload_image))

    # 2. Post using field name "file"
    upload_file = UploadFile(
        file=io.BytesIO(img_bytes),
        filename="test_leaf.jpg",
        headers=Headers({"content-type": "image/jpeg"}),
    )
    res_file = _resolve_coro(predict_crop_disease(file=upload_file))

    # Both get the same kind of response (MODEL_UNAVAILABLE is fine)
    assert res_image.status == res_file.status
    assert res_image.status == InferenceStatus.MODEL_UNAVAILABLE
    assert res_image.is_confident is False
    assert res_file.is_confident is False
    assert "unavailable" in res_image.guidance_message.lower()
    assert "unavailable" in res_file.guidance_message.lower()
