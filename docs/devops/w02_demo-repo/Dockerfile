# syntax=docker/dockerfile:1
FROM python:3.12-slim

ARG APP_VERSION=dev
LABEL org.opencontainers.image.title="week02-docker-demo" \
      org.opencontainers.image.version="${APP_VERSION}"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_VERSION=${APP_VERSION} \
    DATA_FILE=/data/hits.txt

WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

RUN groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app --home-dir /nonexistent app \
    && mkdir -p /data \
    && chown app:app /data

COPY --chown=10001:10001 server.py check.py ./
USER 10001:10001
EXPOSE 8080
CMD ["python", "server.py"]
