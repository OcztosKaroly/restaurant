FROM python:3.13-alpine@sha256:79e7a9b9ff1cbceff819f856fb374477792a5967759d94df266de7b7b4120e6f
RUN pip install --no-cache-dir ansible-core==2.21.4
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 ANSIBLE_NOCOLOR=1
WORKDIR /workspace
CMD ["python", "app/server.py"]
