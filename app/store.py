"""Penyimpanan sementara (in-memory).

Struktur data: dict {id_entri: EntriQR}. Sengaja in-memory supaya fokus
tugasnya ke logika + API + Docker, bukan ke database. Gambar PNG QR
disimpan sebagai bytes di dalam EntriQR, bukan di file.
"""
from __future__ import annotations

from .models import EntriQR

_entri: dict[int, EntriQR] = {}


def simpan(entri: EntriQR) -> EntriQR:
    _entri[entri.id] = entri
    return entri


def ambil(entri_id: int) -> EntriQR | None:
    return _entri.get(entri_id)


def semua() -> list[EntriQR]:
    return list(_entri.values())


def hapus(entri_id: int) -> bool:
    if entri_id in _entri:
        del _entri[entri_id]
        return True
    return False


def reset() -> None:
    """Dipakai test saja — mengosongkan store dan reset counter ID."""
    _entri.clear()
    EntriQR._id_berikutnya = 1
