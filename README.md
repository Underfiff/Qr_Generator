# QR Generator

REST API + frontend React untuk membuat kode QR (link, teks, WiFi, email).
QR dibuat sendiri dengan `qrcode` + Pillow, tanpa API luar.

## Identitas

- **Nama:** Afif Fahri Afrizal
- **NIM:** 2371020001
- **Kelas:** *VII B*
- **Link GitHub:** *https://github.com/Underfiff/Qr_Generator*
- **Link Video (Drive):** *https://drive.google.com/drive/folders/1NCoRYGp-msZkspkZhhfKTBE7PFlZ8I6h?usp=sharing*

## Cara Kerja

Jenis QR menentukan format isinya:

| Jenis | Isi QR |
|---|---|
| link | URL — `https://` ditambahkan otomatis kalau belum ada |
| teks | Teks biasa |
| wifi | `WIFI:T:WPA;S:...;P:...;;` — langsung nyambung pas di-scan |
| email | `mailto:...` |

OOP di `app/models.py`: Encapsulation (`_data`, `_warna` privat),
Inheritance (`KodeQRLink`, `KodeQRText`, `KodeQRWiFi`, `KodeQREmail`
mewarisi `KodeQR`), Polymorphism (`payload()` dan `validasi()` beda
tiap jenis).

## Database

SQLite, tanpa dependensi baru (modul `sqlite3` bawaan Python). File
`qr.db` di root proyek (bisa diubah lewat env `QR_DB_PATH`), satu
tabel `qr_entries` — id, nama, jenis, data, sandi, keamanan, ukuran,
warna, warna_latar, konten_qr, gambar_png (BLOB), dibuat_pada.
Data **tetap ada walau server di-restart**. Di Docker, file-nya ada di
volume `qr-data` (`QR_DB_PATH=/app/data/qr.db`). File `qr.db` tidak
di-commit (sudah di `.gitignore`).

```bash
sqlite3 qr.db "SELECT id, nama, jenis FROM qr_entries;"
```

## Endpoint

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/` | Cek status server |
| GET | `/api/jenis` | Daftar jenis QR + contoh payload |
| POST | `/api/qr` | Buat QR (201, PNG sebagai base64) |
| GET | `/api/qr` | Lihat semua QR, filter `?jenis=` |
| GET | `/api/qr/{id}` | Lihat detail QR |
| GET | `/api/qr/{id}/gambar` | Unduh gambar PNG |
| GET | `/api/qr/{id}/validasi` | Validasi QR tersimpan |
| POST | `/api/qr/validasi` | Validasi isi tanpa menyimpan |
| DELETE | `/api/qr/{id}` | Hapus QR |

## Error

| Status | Kapan |
|---|---|
| 400 | Jenis tidak dikenal, data kosong, ukuran di luar 1–20, warna bukan hex, link tidak valid, email tidak valid, WiFi tanpa sandi |
| 404 | Entri tidak ditemukan |
| 422 | Validasi input (misal ukuran bukan angka) |
| 500 | Error server (aplikasi tidak crash) |

## Menjalankan

```bash
# backend (terminal 1)
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
# Swagger: http://localhost:8000/docs

# frontend (terminal 2)
cd frontend
npm install
npm run dev
# buka http://localhost:3000
```

## Docker

```bash
docker compose up --build
# frontend: http://localhost:3000, backend: http://localhost:8000/docs

# backend saja
docker build -t qr-generator-api .
docker run -p 8000:8000 qr-generator-api
```
