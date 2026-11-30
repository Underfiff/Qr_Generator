"""API QR Generator — FastAPI.

Arsitektur: Client (curl / browser / Swagger UI) -> FastAPI (app ini)
-> logika bisnis + generate QR di app/models.py -> store in-memory
di app/store.py. Semua pertukaran data memakai JSON, kecuali
GET /qr/{id}/gambar yang mengembalikan file PNG. Tanpa API luar —
QR dibuat sendiri dengan qrcode + Pillow, jadi tidak ada yang bisa
mati saat demo.

Error handling:
- 400 : jenis tidak dikenal, data kosong, ukuran di luar 1-20,
        warna bukan format hex, link tanpa http(s), email tidak valid,
        WiFi tanpa sandi / keamanan tidak dikenal.
- 404 : entri dengan ID tersebut tidak ada.
- 422 : validasi input Pydantic (nama kosong, ukuran bukan angka).
- 500 : error tak terduga — ditangkap handler, aplikasi tidak crash.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from .models import JENIS, EntriQR
from .schemas import QRBaru, QRRespons, ValidasiRequest
from . import store

app = FastAPI(
    title="API QR Generator",
    description="REST API sederhana untuk membuat kode QR (link, teks, WiFi, email) — kompre.",
    version="1.0.0",
)

# CORS: frontend React jalan di origin lain (localhost:3000), jadi
# browser harus diizinkan memanggil API ini langsung. Tanpa ini,
# fetch dari React diblokir browser (CORS error) walau API-nya hidup.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Error handler global: 500, aplikasi tidak crash ---
@app.exception_handler(Exception)
async def handler_500(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Terjadi kesalahan di server: {exc}"},
    )


def _buat_kode(data: QRBaru):
    """Bangun objek KodeQR + cek validasi bisnis. Return (kode, error).

    error = (status_code, detail) atau None kalau tidak ada error.
    """
    kelas = JENIS.get(data.jenis.strip().lower())
    if kelas is None:
        return None, (400, f"Jenis '{data.jenis}' tidak dikenal. "
                           f"Pilihan: {sorted(JENIS)}")
    if not 1 <= data.ukuran <= 20:
        return None, (400, f"Ukuran harus 1-20, sekarang {data.ukuran}.")
    kode = kelas(
        nama=data.nama.strip(),
        data=data.data,
        ukuran=data.ukuran,
        warna=data.warna,
        warna_latar=data.warna_latar,
        sandi=data.sandi,
        keamanan=data.keamanan,
    )
    valid, alasan = kode.validasi()
    if not valid:
        return None, (400, alasan)
    return kode, None


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "aplikasi": "API QR Generator"}


@app.get("/jenis", tags=["jenis"])
def daftar_jenis():
    """Daftar jenis QR + contoh datanya + format konten QR-nya."""
    hasil = []
    for kode, kelas in JENIS.items():
        contoh = kelas(nama="contoh", data=kelas.CONTOH, sandi="12345678")
        hasil.append({"kode": kode, "contoh": kelas.CONTOH,
                      "deskripsi": contoh.deskripsi(),
                      "konten_qr_contoh": contoh.payload()})
    return hasil


@app.post("/qr", response_model=QRRespons, status_code=201, tags=["qr"])
def buat_qr(data: QRBaru):
    """Buat QR baru. Gambar PNG dibuat beneran, dikembalikan sebagai base64."""
    kode, error = _buat_kode(data)
    if error:
        status, detail = error
        return JSONResponse(status_code=status, content={"detail": detail})
    return store.simpan(EntriQR(kode)).to_dict()


@app.post("/qr/validasi", tags=["qr"])
def validasi_qr(data: ValidasiRequest):
    """Cek valid tidaknya isi QR, tanpa menyimpan (tidak membuat entri)."""
    kelas = JENIS.get(data.jenis.strip().lower())
    if kelas is None:
        return JSONResponse(
            status_code=400,
            content={"detail": f"Jenis '{data.jenis}' tidak dikenal. "
                               f"Pilihan: {sorted(JENIS)}"},
        )
    kode = kelas(nama="validasi", data=data.data, sandi=data.sandi,
                 keamanan=data.keamanan)
    valid, alasan = kode.validasi()
    return {"jenis": data.jenis, "data": data.data,
            "konten_qr": kode.payload(), "valid": valid, "alasan": alasan}


@app.get("/qr", response_model=list[QRRespons], tags=["qr"])
def daftar_qr(jenis: str | None = None):
    """Semua QR; bisa difilter ?jenis=link / teks / wifi / email."""
    hasil = store.semua()
    if jenis is not None:
        hasil = [e for e in hasil if e.kode.jenis == jenis.strip().lower()]
    return [e.to_dict() for e in hasil]


@app.get("/qr/{entri_id}", response_model=QRRespons, tags=["qr"])
def detail_qr(entri_id: int):
    entri = store.ambil(entri_id)
    if entri is None:
        return JSONResponse(
            status_code=404,
            content={"detail": f"Entri id {entri_id} tidak ditemukan."},
        )
    return entri.to_dict()


@app.get("/qr/{entri_id}/gambar", tags=["qr"])
def gambar_qr(entri_id: int):
    """Gambar PNG QR-nya langsung (bisa dibuka di browser / diunduh)."""
    entri = store.ambil(entri_id)
    if entri is None:
        return JSONResponse(
            status_code=404,
            content={"detail": f"Entri id {entri_id} tidak ditemukan."},
        )
    return Response(content=entri.gambar_png, media_type="image/png")


@app.get("/qr/{entri_id}/validasi", tags=["qr"])
def validasi_tersimpan(entri_id: int):
    """Hasil validasi untuk QR yang sudah tersimpan."""
    entri = store.ambil(entri_id)
    if entri is None:
        return JSONResponse(
            status_code=404,
            content={"detail": f"Entri id {entri_id} tidak ditemukan."},
        )
    valid, alasan = entri.kode.validasi()
    return {"id": entri.id, "jenis": entri.kode.jenis,
            "data": entri.kode.data, "konten_qr": entri.kode.payload(),
            "valid": valid, "alasan": alasan}


@app.delete("/qr/{entri_id}", tags=["qr"])
def hapus_qr(entri_id: int):
    if not store.hapus(entri_id):
        return JSONResponse(
            status_code=404,
            content={"detail": f"Entri id {entri_id} tidak ditemukan."},
        )
    return {"detail": f"Entri id {entri_id} sudah dihapus."}
