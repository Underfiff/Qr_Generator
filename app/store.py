
from __future__ import annotations

import os
import sqlite3
from pathlib import Path

from .models import JENIS, EntriQR

DB_PATH = Path(os.environ.get("QR_DB_PATH", "qr.db"))


def _connect() -> sqlite3.Connection:
    if DB_PATH.parent != Path("."):
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS qr_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT,
            jenis TEXT,
            data TEXT,
            sandi TEXT,
            keamanan TEXT,
            ukuran INTEGER,
            warna TEXT,
            warna_latar TEXT,
            konten_qr TEXT,
            gambar_png BLOB,
            dibuat_pada TEXT
        )"""
    )
    conn.commit()
    return conn


def _dari_baris(baris: sqlite3.Row) -> EntriQR:
    kelas = JENIS[baris["jenis"]]
    kode = kelas(
        nama=baris["nama"],
        data=baris["data"],
        ukuran=baris["ukuran"],
        warna=baris["warna"],
        warna_latar=baris["warna_latar"],
        sandi=baris["sandi"],
        keamanan=baris["keamanan"],
    )
    return EntriQR(
        kode,
        id=baris["id"],
        dibuat_pada=baris["dibuat_pada"],
        gambar_png=baris["gambar_png"],
    )


def simpan(entri: EntriQR) -> EntriQR:
    # ID dari database yang berlaku: INSERT tanpa id, lalu pakai
    # lastrowid sebagai id entri (counter class disinkronkan).
    conn = _connect()
    try:
        cur = conn.execute(
            """INSERT INTO qr_entries
               (nama, jenis, data, sandi, keamanan, ukuran, warna,
                warna_latar, konten_qr, gambar_png, dibuat_pada)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                entri.kode.nama,
                entri.kode.jenis,
                entri.kode.data,
                entri.kode.sandi,
                entri.kode.keamanan,
                entri.kode.ukuran,
                entri.kode.warna,
                entri.kode.warna_latar,
                entri.kode.payload(),
                entri.gambar_png,
                entri.dibuat_pada,
            ),
        )
        conn.commit()
        entri.id = cur.lastrowid
        EntriQR._id_berikutnya = max(EntriQR._id_berikutnya, entri.id + 1)
        return entri
    finally:
        conn.close()


def ambil(entri_id: int) -> EntriQR | None:
    conn = _connect()
    try:
        baris = conn.execute(
            "SELECT * FROM qr_entries WHERE id = ?", (entri_id,)
        ).fetchone()
        return _dari_baris(baris) if baris is not None else None
    finally:
        conn.close()


def semua() -> list[EntriQR]:
    conn = _connect()
    try:
        baris = conn.execute("SELECT * FROM qr_entries ORDER BY id").fetchall()
        return [_dari_baris(b) for b in baris]
    finally:
        conn.close()


def hapus(entri_id: int) -> bool:
    conn = _connect()
    try:
        cur = conn.execute("DELETE FROM qr_entries WHERE id = ?", (entri_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def reset() -> None:
    """Dipakai test saja — mengosongkan tabel dan reset counter ID."""
    conn = _connect()
    try:
        conn.execute("DELETE FROM qr_entries")
        conn.execute("DELETE FROM sqlite_sequence WHERE name = 'qr_entries'")
        conn.commit()
    finally:
        conn.close()
    EntriQR._id_berikutnya = 1
