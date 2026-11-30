"""Model bisnis QR Generator.

OOP yang dipakai (minimal 2 pilar, di sini 3 pilar):
1. Encapsulation  : data dan warna disimpan sebagai atribut privat (_data,
                    _warna, _warna_latar) dan hanya dibaca lewat property.
2. Inheritance     : KodeQRLink, KodeQRText, KodeQRWiFi, dan KodeQREmail
                    mewarisi class KodeQR.
3. Polymorphism    : method payload() dan validasi() beda rumusnya di tiap
                    turunan — data yang sama menghasilkan isi QR yang
                    berbeda — tapi dipanggil dengan cara yang sama dari
                    endpoint.

QR dibuat beneran (bukan gambar contoh) dengan library qrcode + Pillow,
di memori saja (BytesIO), tanpa API luar — jadi tidak ada yang bisa mati
saat demo.
"""
from __future__ import annotations

import io
import re
from abc import ABC, abstractmethod
from datetime import datetime

import qrcode
from qrcode.constants import ERROR_CORRECT_M

WARNA_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class KodeQR(ABC):
    """Induk semua kode QR. Ukuran = box_size QR (1-20)."""

    def __init__(
        self,
        nama: str,
        data: str,
        ukuran: int = 10,
        warna: str = "#000000",
        warna_latar: str = "#FFFFFF",
        sandi: str | None = None,
        keamanan: str | None = None,
    ):
        self.nama = nama
        self._data = data
        self._warna = warna
        self._warna_latar = warna_latar
        self.ukuran = ukuran
        self.sandi = sandi
        self.keamanan = keamanan

    @property
    def data(self) -> str:
        return self._data

    @property
    def warna(self) -> str:
        return self._warna

    @property
    def warna_latar(self) -> str:
        return self._warna_latar

    @abstractmethod
    def payload(self) -> str:
        """Isi yang benar-benar dikodekan ke dalam QR (polymorphism)."""

    @abstractmethod
    def deskripsi(self) -> str:
        """Penjelasan singkat jenis QR ini."""

    def validasi(self) -> tuple[bool, str]:
        """Validasi umum: data tidak kosong, warna format hex #RRGGBB."""
        if not self._data or not self._data.strip():
            return False, "Data tidak boleh kosong."
        if not WARNA_RE.match(self._warna):
            return False, f"Warna '{self._warna}' bukan format hex, contoh #000000."
        if not WARNA_RE.match(self._warna_latar):
            return False, f"Warna latar '{self._warna_latar}' bukan format hex, contoh #FFFFFF."
        return True, "Valid."

    def buat_gambar_png(self) -> bytes:
        """Generate PNG QR beneran, di memori. Mengembalikan bytes PNG."""
        qr = qrcode.QRCode(
            error_correction=ERROR_CORRECT_M,
            box_size=self.ukuran,
            border=4,
        )
        qr.add_data(self.payload())
        qr.make(fit=True)
        img = qr.make_image(fill_color=self._warna, back_color=self._warna_latar)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()

    def lebar_px(self) -> int:
        """Lebar gambar (px) — dihitung dari PNG yang dihasilkan."""
        from PIL import Image

        with Image.open(io.BytesIO(self.buat_gambar_png())) as img:
            return img.size[0]

    def to_dict(self, gambar_base64: str = "") -> dict:
        valid, alasan = self.validasi()
        return {
            "nama": self.nama,
            "jenis": self.jenis,
            "data": self._data,
            "konten_qr": self.payload(),
            "deskripsi": self.deskripsi(),
            "ukuran": self.ukuran,
            "warna": self._warna,
            "warna_latar": self._warna_latar,
            "valid": valid,
            "alasan_validasi": alasan,
            "gambar_base64": gambar_base64,
        }


class KodeQRLink(KodeQR):
    """QR link: https:// ditambahkan otomatis kalau belum ada."""

    jenis = "link"
    CONTOH = "https://www.google.com"

    @staticmethod
    def normalisasi_url(data: str) -> str:
        """Tambah https:// kalau belum ada skema. 'www.google.com' ->
        'https://www.google.com'; 'https://...' dibiarkan apa adanya."""
        url = data.strip()
        if not url:
            return ""
        if not url.lower().startswith(("http://", "https://")):
            url = "https://" + url
        return url

    def payload(self) -> str:
        return self.normalisasi_url(self._data)

    def deskripsi(self) -> str:
        return "QR berisi alamat website (URL)."

    def validasi(self) -> tuple[bool, str]:
        valid, alasan = super().validasi()
        if not valid:
            return valid, alasan
        url = self.payload()
        sisa = url.split("://", 1)[1] if "://" in url else ""
        if not sisa.strip() or any(c.isspace() for c in url):
            return False, "Link tidak valid."
        return True, "Valid."


class KodeQRText(KodeQR):
    """QR teks biasa: data apa saja yang tidak kosong."""

    jenis = "teks"
    CONTOH = "Halo, ini QR teks!"

    def payload(self) -> str:
        return self._data.strip()

    def deskripsi(self) -> str:
        return "QR berisi teks biasa."


class KodeQRWiFi(KodeQR):
    """QR WiFi: payload format standar WIFI:T:...;S:...;P:...;;"""

    jenis = "wifi"
    CONTOH = "KostAnakBaik"

    def payload(self) -> str:
        keamanan = (self.keamanan or "WPA").upper()
        sandi = self.sandi or ""
        return f"WIFI:T:{keamanan};S:{self._data.strip()};P:{sandi};;"

    def deskripsi(self) -> str:
        return "QR berisi nama dan sandi WiFi (format WIFI:T:...;S:...;P:...;;)."

    def validasi(self) -> tuple[bool, str]:
        valid, alasan = super().validasi()
        if not valid:
            return valid, alasan
        keamanan = (self.keamanan or "WPA").upper()
        if keamanan not in ("WPA", "WEP", "NOPASS"):
            return False, "Keamanan WiFi harus WPA, WEP, atau nopass."
        if keamanan != "NOPASS" and not self.sandi:
            return False, "WiFi WPA/WEP wajib diisi sandi."
        return True, "Valid."


class KodeQREmail(KodeQR):
    """QR email: payload mailto:alamat."""

    jenis = "email"
    CONTOH = "afif@example.com"

    def payload(self) -> str:
        return f"mailto:{self._data.strip()}"

    def deskripsi(self) -> str:
        return "QR berisi alamat email (format mailto:)."

    def validasi(self) -> tuple[bool, str]:
        valid, alasan = super().validasi()
        if not valid:
            return valid, alasan
        if not EMAIL_RE.match(self._data.strip()):
            return False, "Email tidak valid, contoh afif@example.com."
        return True, "Valid."


JENIS: dict[str, type[KodeQR]] = {
    "link": KodeQRLink,
    "teks": KodeQRText,
    "wifi": KodeQRWiFi,
    "email": KodeQREmail,
}


class EntriQR:
    """Satu QR yang sudah dibuat + gambar PNG-nya (bytes, in-memory)."""

    _id_berikutnya = 1

    def __init__(self, kode: KodeQR):
        self.id = EntriQR._id_berikutnya
        EntriQR._id_berikutnya += 1
        self.kode = kode
        self.dibuat_pada = datetime.now().isoformat(timespec="seconds")
        self._gambar_png = kode.buat_gambar_png()

    @property
    def gambar_png(self) -> bytes:
        return self._gambar_png

    def to_dict(self) -> dict:
        import base64

        gambar_base64 = base64.b64encode(self._gambar_png).decode("ascii")
        d = self.kode.to_dict(gambar_base64)
        d["ukuran_bytes"] = len(self._gambar_png)
        return {"id": self.id, "dibuat_pada": self.dibuat_pada, **d}
