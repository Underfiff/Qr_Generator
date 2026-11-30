# QR Generator API (FastAPI + Docker + React)

Proyek Kompre: Fundamental Pemrograman, Arsitektur API, dan Containerization (Docker).

## Identitas Mahasiswa

| | |
|---|---|
| **Nama** | Afif Fahri Afrizal |
| **NIM** | 2371020001 |
| **Kelas** | VII B |

## Tautan Pengumpulan

| | |
|---|---|
| **Repositori GitHub** |https://github.com/Underfiff/Qr_Generator |
| **Video Tutorial (Google Drive)** | _(https://drive.google.com/drive/folders/1NCoRYGp-msZkspkZhhfKTBE7PFlZ8I6h?usp=drive_link |

## Deskripsi Aplikasi

REST API untuk membuat kode QR dengan empat jenis isi: **link, teks, WiFi, dan email**. Gambar QR dibuat sendiri di backend memakai library `qrcode` + Pillow (tanpa API eksternal), dikembalikan sebagai PNG base64 dalam JSON, dan bisa diunduh. Tersedia frontend React sebagai antarmuka, dan seluruhnya bisa dijalankan dengan Docker.

## Penerapan Poin Tugas

### A. Fundamental Pemrograman & OOP

- **Variabel, tipe data, operator, percabangan, perulangan:** validasi tiap jenis QR dan pembentukan payload di [app/models.py](app/models.py).
- **Function dan struktur data:** penyimpanan sementara (dictionary berisi entri QR) dan fungsi `simpan`, `ambil`, `semua`, `hapus` di [app/store.py](app/store.py). Daftar jenis QR memakai dictionary.
- **OOP (3 pilar):**

| Pilar | Penerapan |
|---|---|
| Encapsulation | Atribut privat `_data`, `_warna`, `_warna_latar` di `KodeQR`, diakses lewat `@property` |
| Inheritance | `KodeQRLink`, `KodeQRText`, `KodeQRWiFi`, `KodeQREmail` mewarisi `KodeQR` |
| Polymorphism / Abstraction | `KodeQR` adalah abstract class (`ABC`) dengan `payload()` dan `deskripsi()` abstrak. Tiap subclass mengimplementasikan dan meng-override `validasi()` dengan caranya sendiri |

### B. Arsitektur, API, dan Error Handling

- **Arsitektur Client-Server:** frontend React (port 3000) memanggil backend FastAPI (port 8000) lewat HTTP, pertukaran data berformat **JSON**.
- **Error handling:** `try/except` di endpoint agar aplikasi tidak crash, serta validasi input.

| Kode | Kondisi |
|---|---|
| 400 | Jenis tidak dikenal, data kosong, ukuran di luar 1-20, warna bukan hex, link tanpa http(s), email tidak valid, WiFi tanpa sandi |
| 404 | Entri QR tidak ditemukan |
| 422 | Tipe input salah (misal ukuran bukan angka) |
| 500 | Error server (ditangkap, aplikasi tetap hidup) |

### C. Docker

- [Dockerfile](Dockerfile): image backend (Python 3.12 slim).
- [frontend/Dockerfile](frontend/Dockerfile): image frontend.
- [docker-compose.yml](docker-compose.yml): menjalankan backend + frontend sekaligus (nilai tambah).

## Struktur Repositori

```
app/                  Backend FastAPI (main.py, models.py, schemas.py, store.py)
frontend/             Frontend React + Vite + TypeScript
tests/test_api.py     Test pytest (skenario normal dan error)
Dockerfile            Image backend
docker-compose.yml    Backend + frontend
requirements.txt      Dependency Python
```

## Endpoint

| Method | Path | Fungsi |
|---|---|---|
| GET | `/` | Health check |
| GET | `/jenis` | Jenis QR dan contoh datanya |
| POST | `/qr` | Buat QR (201) |
| POST | `/qr/validasi` | Validasi isi tanpa menyimpan |
| GET | `/qr` | Daftar QR (filter `?jenis=`) |
| GET | `/qr/{id}` | Detail QR |
| GET | `/qr/{id}/gambar` | Unduh gambar PNG |
| GET | `/qr/{id}/validasi` | Validasi QR tersimpan |
| DELETE | `/qr/{id}` | Hapus QR |

Dokumentasi interaktif (Swagger): http://localhost:8000/docs

## Cara Menjalankan

### 1. Docker Compose (backend + frontend)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend / Swagger: http://localhost:8000/docs

Hentikan dengan `Ctrl+C`, lalu `docker compose down`.

