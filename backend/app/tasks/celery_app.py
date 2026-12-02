from celery import Celery
from celery.signals import worker_process_init

from app.core.config import get_settings
from app.db.session import engine

settings = get_settings()

celery_app = Celery(
    "servicebook",
    broker=settings.celery_broker_url,
    include=["app.tasks.notifications"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    task_ignore_result=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    broker_connection_timeout=2,
    broker_connection_retry_on_startup=True,
    timezone="UTC",
    enable_utc=True,
)


@worker_process_init.connect
def reset_database_pool(**kwargs) -> None:
    engine.dispose(close=False)
