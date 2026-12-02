#!/bin/sh
set -e

alembic upgrade head

# Free hosting has no shell, so demo data is seeded on start. The seed never overwrites rows.
if [ "${SEED_ON_START:-false}" = "true" ]; then
    python -m scripts.seed
fi

# Free hosting has no background workers, so the Celery worker shares this container
if [ "${RUN_WORKER:-false}" = "true" ]; then
    celery -A app.tasks.celery_app:celery_app worker --pool=solo --loglevel=info &
fi

exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
