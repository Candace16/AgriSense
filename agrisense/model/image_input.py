"""Identical RGB decoding and resizing for training and Keras serving."""
from io import BytesIO

import numpy as np
from PIL import Image

IMAGE_SIZE = (160, 160)


class ImageSizeOutsideLimits(ValueError):
    """Source dimensions fall outside the caller's input budget."""


def decode_rgb(data: bytes, *, allowed_formats=None, min_side=None, max_pixels=None) -> np.ndarray:
    with Image.open(BytesIO(data)) as image:
        if allowed_formats is not None and image.format not in allowed_formats:
            raise ValueError("Unsupported image format")
        if min_side is not None and min(image.size) < min_side:
            raise ImageSizeOutsideLimits("Image dimensions too small")
        if max_pixels is not None and image.width * image.height > max_pixels:
            raise ImageSizeOutsideLimits("Image exceeds pixel budget")
        rgb = image.convert("RGB")
        resized = rgb.resize(IMAGE_SIZE, Image.Resampling.BILINEAR)
        return np.asarray(resized, dtype=np.float32)
