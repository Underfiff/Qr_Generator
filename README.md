# API QR Generator — Kompre (API + Docker)

REST API sederhana untuk membuat kode QR (link, teks, WiFi, email), dibuat
dengan **Python + FastAPI**, dijalankan di dalam **Docker**. Ini ide simple
#6 dari daftar ide 30 Nov 2026: tanpa API luar — QR dibuat sendiri dengan
library `qrcode` + Pillow — jadi tidak ada yang bisa mati saat demo;
kodenya pendek dan dosen langsung paham.

## Identitas

- **Nama:** Afif Fahri Afrizal
- **NIM:** 2371020001
- **Kelas:** *(isi kelasmu — misal SI 22 A)*
- **Link GitHub:** *(isi setelah push)*
- **Link Video (Drive):** *(isi setelah upload, akses "Anyone with the link")*

## Fitur

- Lihat jenis QR + contoh datanya (`GET /jenis`): link, teks, wifi, email
- Buat QR — gambar PNG dibuat beneran, dikembalikan sebagai base64
  dan bisa diunduh langsung (`POST /qr`, `GET /qr/{id}/gambar`)
- Lihat semua QR / filter per jenis, lihat detail (`GET /qr`, `GET /qr/{id}`)
- Validasi isi QR tanpa menyimpan (`POST /qr/validasi`) dan validasi QR
  yang sudah tersimpan (`GET /qr/{id}/validasi`)
- Hapus QR (`DELETE /qr/{id}`)
- Error handling: **400** (jenis tidak dikenal / data kosong / ukuran di
  luar 1-20 / warna bukan hex / link tanpa http(s) / email tidak valid /
  WiFi tanpa sandi), **404** (entri tidak ditemukan), **422** (validasi
  input, misal ukuran bukan angka), **500** (error server, aplikasi
  tidak crash)
- Dokumentasi interaktif otomatis: buka `http://localhost:8000/docs` (Swagger UI)

## OOP yang dipakai

| Pilar | Di mana |
|---|---|
| Encapsulation | Data dan warna disimpan privat (`_data`, `_warna`, `_warna_latar`) di `KodeQR`, dibaca lewat property |
| Inheritance | `KodeQRLink`, `KodeQRText`, `KodeQRWiFi`, dan `KodeQREmail` mewarisi `KodeQR` |
| Polymorphism | `payload()` dan `validasi()` beda tiap jenis — data sama (`afif@example.com`) menghasilkan `afif@example.com` untuk teks dan `mailto:afif@example.com` untuk email; WiFi menghasilkan `WIFI:T:WPA;S:...;P:...;;` |

Struktur data: `dict` untuk registry jenis dan penyimpanan entri in-memory
(`app/store.py`). Logika bisnis + generate QR di `app/models.py`, skema +
validasi di `app/schemas.py`, endpoint di `app/main.py`.

Jenis QR: link (data harus diawali `http://`/`https://`), teks (teks apa
saja), wifi (SSID + sandi; payload format `WIFI:T:WPA;S:...;P:...;;`),
email (harus format email; payload `mailto:...`). Ukuran QR 1-20
(default 10). Gambar PNG dibuat di memori (BytesIO), tidak disimpan
sebagai file.

## Cara menjalankan (tanpa Docker)

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
# buka http://localhost:8000/docs
```

## Cara menjalankan (Docker)

```bash
docker build -t qr-generator-api .
docker run -p 8000:8000 qr-generator-api
# buka http://localhost:8000/docs
```

> **Jujur:** `docker build` dan `docker run` **belum bisa dites di mesin
> ini** (tidak ada Docker di VM ini). Wajib dites sekali di laptop sebelum
> rekam video, dan pastikan Swagger UI `http://localhost:8000/docs`
> kebuka dari dalam container.

## Frontend (React)

Frontend React (Vite + TypeScript, CSS polos — tanpa Tailwind) di
`frontend/`, desain Neobrutalism (background cream `#FAFADF`, border
2px `#111`, hard shadow `4px 4px 0 #111`, DM Sans, heading lowercase).
Isinya: form buat QR (link / teks / WiFi / email), gambar PNG hasil,
unduh PNG, salin isi QR, daftar + filter per jenis, detail, validasi,
dan hapus. Error backend (400/404/422) ditampilkan apa adanya di kotak
error; kalau backend mati, tampil kotak "backend tidak terjangkau".

```bash
# 1) jalankan backend dulu (terminal 1)
uvicorn app.main:app --reload
# 2) jalankan frontend (terminal 2)
cd frontend
npm install
npm run dev
# buka http://localhost:3000
```

Alamat backend dibaca dari `VITE_API_URL` (lihat `frontend/.env.example`),
default `http://localhost:8000`. Backend sudah mengizinkan CORS dari
origin mana pun, jadi fetch dari React (port 3000) tidak diblokir browser.

### Frontend + backend sekaligus (docker compose)

```bash
docker compose up --build
# frontend: http://localhost:3000
# backend / Swagger: http://localhost:8000/docs
```

> **Jujur:** `docker compose up` juga **belum bisa dites di mesin ini**
> (tidak ada Docker di VM ini). Wajib dites sekali di laptop. Catatan
> teknis: `VITE_API_URL` ditanam saat build image frontend (build arg di
> `frontend/Dockerfile`), jadi nilainya harus alamat yang bisa dijangkau
> browser — defaultnya `http://localhost:8000`, benar untuk demo di laptop
> yang sama. Backend saja tetap bisa dipakai tanpa frontend, lewat Swagger
> UI di `http://localhost:8000/docs`.

## Test

```bash
pytest -v
# 15 test: skenario normal + error 400/404/422
```

## Contoh curl

```bash
# QR link -> 201, gambar PNG 1.495 byte, base64 diawali iVBOR
curl -X POST http://localhost:8000/qr \
  -H "Content-Type: application/json" \
  -d '{"nama": "Google", "jenis": "link", "data": "https://www.google.com"}'

# QR WiFi -> konten WIFI:T:WPA;S:KostAnakBaik;P:rahasia123;;
curl -X POST http://localhost:8000/qr \
  -H "Content-Type: application/json" \
  -d '{"nama": "WiFi Kost", "jenis": "wifi", "data": "KostAnakBaik", "sandi": "rahasia123", "keamanan": "WPA"}'

# unduh gambar PNG-nya langsung
curl http://localhost:8000/qr/1/gambar -o qr-google.png

# validasi tanpa menyimpan -> valid false (link tanpa http)
curl -X POST http://localhost:8000/qr/validasi \
  -H "Content-Type: application/json" \
  -d '{"jenis": "link", "data": "www.google.com"}'

# error: ukuran di luar 1-20 -> 400
curl -X POST http://localhost:8000/qr \
  -H "Content-Type: application/json" \
  -d '{"nama": "X", "jenis": "teks", "data": "halo", "ukuran": 25}'

# error: entri tidak ada -> 404
curl http://localhost:8000/qr/999
```

## Rencana commit GitHub (minimal 5, bertahap)

```bash
git init
git add app/models.py app/schemas.py app/store.py
git commit -m "feat: tambah model OOP KodeQR dan generate PNG"
git add app/main.py
git commit -m "feat: tambah endpoint REST API FastAPI"
git add requirements.txt
git commit -m "chore: tambah requirements FastAPI, qrcode, dan Pillow"
git add Dockerfile .dockerignore
git commit -m "feat: tambah Dockerfile untuk containerization"
git add tests/test_api.py
git commit -m "test: tambah test API normal dan error"
git add frontend/
git commit -m "feat: tambah frontend React (form, hasil QR, daftar, validasi)"
git add frontend/Dockerfile docker-compose.yml
git commit -m "feat: tambah Dockerfile frontend dan docker-compose"
git add README.md NASKAH_VIDEO.md
git commit -m "docs: tambah README dan naskah video"
git branch -M main
git remote add origin https://github.com/<username>/qr-generator-api.git
git push -u origin main
```

> Buat repo **publik** baru di GitHub dulu sebelum `git remote add`.
> Jangan commit folder `.venv/` — sudah ada di `.gitignore`.
