"""Tests for FastAPI CORS policy enforcement."""

from starlette.datastructures import Headers, MutableHeaders
from starlette.middleware.cors import CORSMiddleware
from agrisense.api.main import app


def _get_cors_middleware() -> CORSMiddleware:
    cors_mw = next(m for m in app.user_middleware if m.cls == CORSMiddleware)
    return CORSMiddleware(app=lambda s, r, s_: None, **cors_mw.kwargs)


def test_cors_no_wildcard_in_origins():
    """Verify wildcard '*' is strictly excluded from CORS allowed origins."""
    cm = _get_cors_middleware()
    assert "*" not in cm.allow_origins
    assert cm.allow_all_origins is False


def test_cors_allowed_origin_header():
    """Request with an allowed origin to /api/v1/health receives Access-Control-Allow-Origin."""
    cm = _get_cors_middleware()
    allowed_origin = "http://localhost:5173"
    assert cm.is_allowed_origin(allowed_origin) is True

    # Preflight OPTIONS request for /api/v1/health
    req_headers = Headers({
        "origin": allowed_origin,
        "access-control-request-method": "GET",
    })
    preflight = cm.preflight_response(req_headers)
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == allowed_origin


def test_cors_disallowed_origin_header():
    """Request with an unauthorized origin to /api/v1/health must NOT receive Access-Control-Allow-Origin."""
    cm = _get_cors_middleware()
    disallowed_origin = "https://malicious-external-site.com"
    assert cm.is_allowed_origin(disallowed_origin) is False

    # Preflight OPTIONS request for unauthorized origin
    req_headers = Headers({
        "origin": disallowed_origin,
        "access-control-request-method": "GET",
    })
    preflight = cm.preflight_response(req_headers)
    assert preflight.status_code == 400
    assert "access-control-allow-origin" not in preflight.headers
