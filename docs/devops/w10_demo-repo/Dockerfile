FROM python:3.13-alpine
WORKDIR /work
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY tests ./tests
RUN TRACE_EXPORT=off python -m unittest discover -s tests -v
USER 1000:1000
CMD ["python", "-m", "app.server"]
