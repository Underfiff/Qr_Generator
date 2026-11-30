# Pakai Python 3.12 slim — kecil, cukup untuk FastAPI
FROM python:3.12-slim

WORKDIR /app

# Install dependency dulu (supaya layer ini ter-cache kalau kode berubah)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Baru salin kode aplikasi
COPY app ./app

EXPOSE 8000

# Jalankan API di port 8000, bisa diakses dari luar container
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
