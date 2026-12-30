FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/app/apps/api/src
COPY apps/api/src/ apps/api/src/
COPY data/educational/ data/educational/
RUN mkdir -p data/local && chown -R 10001:10001 data/local
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health',timeout=3)"
CMD ["python","-m","vira","--host","0.0.0.0","--port","8000"]
