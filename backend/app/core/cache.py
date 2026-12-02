import logging
from functools import lru_cache

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


@lru_cache
def get_redis_client() -> redis.Redis:
    return redis.Redis.from_url(
        get_settings().redis_url,
        decode_responses=True,
        socket_connect_timeout=1,
        socket_timeout=1,
    )


class Cache:
    """Thin Redis wrapper that fails open.

    If Redis is unreachable the application keeps working uncached instead of
    returning errors, so Redis is an optimization and never a hard dependency.
    """

    def __init__(self, client: redis.Redis | None = None) -> None:
        self.client = client or get_redis_client()

    def get(self, key: str) -> str | None:
        try:
            return self.client.get(key)
        except redis.RedisError as exc:
            logger.warning("Cache read failed: %s", exc)
            return None

    def set(self, key: str, value: str, ttl_seconds: int) -> None:
        try:
            self.client.set(key, value, ex=ttl_seconds)
        except redis.RedisError as exc:
            logger.warning("Cache write failed: %s", exc)

    def get_version(self, namespace: str) -> int:
        try:
            return int(self.client.get(f"{namespace}:version") or 0)
        except redis.RedisError as exc:
            logger.warning("Cache version read failed: %s", exc)
            return 0

    def bump_version(self, namespace: str) -> None:
        try:
            self.client.incr(f"{namespace}:version")
        except redis.RedisError as exc:
            logger.warning("Cache invalidation failed: %s", exc)
