"""Skema request/response (Pydantic).

Validasi Pydantic di sini menghasilkan 422 (misal ukuran bukan angka,
atau jenis tidak diisi). Validasi bisnis — data kosong, jenis tidak
dikenal, ukuran di luar 1-20, warna bukan hex — dicek di app/main.py
dan menghasilkan 400, sebelum QR dibuat.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class QRBaru(BaseModel):
    nama: str = Field(..., min_length=1, description="Nama/label QR, tidak boleh kosong")
    jenis: str = Field(..., description="'link', 'teks', 'wifi', atau 'email'")
    data: str = Field(..., description="Isi QR (URL / teks / SSID WiFi / email). Boleh kosong di skema, dicek di endpoint -> 400.")
    ukuran: int = Field(10, ge=1, le=100, description="Box size QR, yang diterima 1-20")
    warna: str = Field("#000000", description="Warna QR format hex, contoh #000000")
    warna_latar: str = Field("#FFFFFF", description="Warna latar format hex, contoh #FFFFFF")
    sandi: str | None = Field(None, description="Sandi WiFi (wajib untuk jenis wifi WPA/WEP)")
    keamanan: str | None = Field("WPA", description="Keamanan WiFi: WPA, WEP, atau nopass")


class ValidasiRequest(BaseModel):
    jenis: str = Field(..., description="'link', 'teks', 'wifi', atau 'email'")
    data: str = Field(..., description="Isi yang mau divalidasi")
    sandi: str | None = None
    keamanan: str | None = "WPA"


class QRRespons(BaseModel):
    id: int
    nama: str
    jenis: str
    data: str
    konten_qr: str
    deskripsi: str
    ukuran: int
    warna: str
    warna_latar: str
    valid: bool
    alasan_validasi: str
    ukuran_bytes: int
    dibuat_pada: str
    gambar_base64: str
