import json
import logging

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)
_client: redis.Redis | None = None
_disabled = False


def _connection() -> redis.Redis | None:
    global _client, _disabled
    if _disabled:
        return None
    if _client is not None:
        return _client
    try:
        client = redis.Redis.from_url(get_settings().redis_url, socket_connect_timeout=0.4, decode_responses=True)
        client.ping()
        _client = client
        return client
    except Exception:
        logger.info("Redis is not reachable; search caching is off")
        _disabled = True
        return None


def redis_status() -> str:
    client = _connection()
    if client is None:
        return "unavailable"
    try:
        client.ping()
        return "ok"
    except Exception:
        return "unavailable"


def cache_get(key: str) -> dict | None:
    client = _connection()
    if client is None:
        return None
    try:
        raw = client.get(key)
        if not raw:
            return None
        data = json.loads(raw)
        data["cached"] = True
        return data
    except Exception:
        logger.warning("Redis read failed", exc_info=True)
        return None


def cache_set(key: str, value: dict, ttl: int = 60) -> None:
    client = _connection()
    if client is None:
        return
    try:
        payload = dict(value)
        payload["cached"] = False
        client.setex(key, ttl, json.dumps(payload))
    except Exception:
        logger.warning("Redis write failed", exc_info=True)


def clear_search_cache() -> None:
    client = _connection()
    if client is None:
        return
    try:
        keys = list(client.scan_iter("search:*", count=200))
        if keys:
            client.delete(*keys)
    except Exception:
        logger.warning("Could not clear the search cache", exc_info=True)
