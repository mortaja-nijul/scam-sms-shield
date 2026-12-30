# Scam SMS Shield API: FastAPI, the trained model and the rule engine.
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app
COPY models ./models
COPY index.py .

# Run as a normal user. SQLite, the fallback database, lives in /data.
RUN useradd --create-home --uid 10001 shield && mkdir -p /data && chown shield /data
USER shield

ENV DATABASE_URL=sqlite:////data/scam_sms_shield.db \
    PORT=8000

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ[\"PORT\"]}/api/v1/health', timeout=4)"

# No --proxy-headers: the rate limit decides for itself which proxy headers to
# trust (see TRUST_PROXY_HEADERS in .env.example).
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --no-server-header"]
