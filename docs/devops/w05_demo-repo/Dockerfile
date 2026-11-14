FROM python:3.12-slim
ARG REQUIREMENTS_FILE=requirements.txt
WORKDIR /app
COPY requirements*.txt ./
RUN python -m pip install --no-cache-dir -r "${REQUIREMENTS_FILE}"
COPY --chown=10001:10001 app.py client.py ./
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
EXPOSE 8080
CMD ["python", "app.py"]
