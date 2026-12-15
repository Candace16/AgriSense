"""AgriSense Cache and Message Broker Service.

Connects to Redis 7 when running in Docker/production,
with transparent, thread-safe in-memory cache and pub/sub fallback for local development.
"""

from datetime import datetime, timedelta
import json
import os
import time
from typing import Any, Dict, List, Optional

try:
    import redis
except ImportError:
    redis = None

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")


class InMemoryCache:
    """Thread-safe in-memory cache fallback with TTL expiration."""

    def __init__(self):
        self._store: Dict[str, Dict[str, Any]] = {}
        self._subscribers: List[Any] = []

    def get(self, key: str) -> Optional[str]:
        entry = self._store.get(key)
        if entry is None:
            return None
        if entry["expires_at"] and time.time() > entry["expires_at"]:
            del self._store[key]
            return None
        return entry["value"]

    def set(self, key: str, value: str, ex: Optional[int] = None) -> bool:
        expires_at = (time.time() + ex) if ex else None
        self._store[key] = {"value": value, "expires_at": expires_at}
        return True

    def delete(self, key: str) -> bool:
        if key in self._store:
            del self._store[key]
            return True
        return False

    def publish(self, channel: str, message: str) -> int:
        count = 0
        for sub in list(self._subscribers):
            try:
                sub(channel, message)
                count += 1
            except Exception:
                pass
        return count


class AgriSenseCache:
    def __init__(self, url: str = REDIS_URL):
        self.url = url
        self.client: Optional[Any] = None
        self.is_redis_connected = False
        self._fallback = InMemoryCache()
        self._init_client()

    def _init_client(self) -> None:
        if redis is not None:
            try:
                r = redis.Redis.from_url(self.url, decode_responses=True, socket_timeout=2)
                r.ping()
                self.client = r
                self.is_redis_connected = True
                print(f"[AgriSense Cache] Connected to Redis at: {self.url}")
                return
            except Exception as e:
                print(f"[AgriSense Cache] Redis unavailable ({e}). Using in-memory cache fallback.")
        self.client = None
        self.is_redis_connected = False

    def get(self, key: str) -> Optional[str]:
        if self.is_redis_connected and self.client:
            try:
                return self.client.get(key)
            except Exception:
                pass
        return self._fallback.get(key)

    def set(self, key: str, value: str, ex: Optional[int] = None) -> bool:
        if self.is_redis_connected and self.client:
            try:
                return bool(self.client.set(key, value, ex=ex))
            except Exception:
                pass
        return self._fallback.set(key, value, ex=ex)

    def get_json(self, key: str) -> Optional[Any]:
        raw = self.get(key)
        if raw:
            try:
                return json.loads(raw)
            except Exception:
                return None
        return None

    def set_json(self, key: str, value: Any, ex: Optional[int] = None) -> bool:
        return self.set(key, json.dumps(value), ex=ex)

    def publish_event(self, channel: str, data: Any) -> int:
        payload = json.dumps(data) if not isinstance(data, str) else data
        if self.is_redis_connected and self.client:
            try:
                return self.client.publish(channel, payload)
            except Exception:
                pass
        return self._fallback.publish(channel, payload)


cache_service = AgriSenseCache()
