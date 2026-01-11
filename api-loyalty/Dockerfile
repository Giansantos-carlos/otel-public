FROM python:3.11-slim

WORKDIR /app

COPY api-loyalty/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY api-loyalty/ .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3004"]
