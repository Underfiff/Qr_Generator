"""Test API QR Generator — jalankan: pytest -v

Mencakup skenario normal + skenario error (400 / 404 / 422) yang juga
didemokan di video.
"""
import base64

from fastapi.testclient import TestClient

from app.main import app
from app import store

client = TestClient(app, raise_server_exceptions=False)


def setup_function():
    store.reset()


def test_root_ok():
    r = client.get("/api/")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_jenis_ada_empat():
    r = client.get("/api/jenis")
    assert r.status_code == 200
    kode = [j["kode"] for j in r.json()]
    assert kode == ["link", "teks", "wifi", "email"]


def test_buat_qr_link_png_beneran():
    r = client.post("/api/qr", json={
        "nama": "Google", "jenis": "link", "data": "https://www.google.com",
    })
    assert r.status_code == 201
    d = r.json()
    assert d["konten_qr"] == "https://www.google.com"
    assert d["valid"] is True
    # PNG beneran: base64-nya diawali iVBOR (header PNG) dan bisa di-decode
    assert d["gambar_base64"].startswith("iVBOR")
    raw = base64.b64decode(d["gambar_base64"])
    assert raw[:8] == b"\x89PNG\r\n\x1a\n"
    assert d["ukuran_bytes"] == len(raw)
    assert d["ukuran_bytes"] > 500


def test_polymorphism_konten_beda():
    # Data sama, jenis beda -> konten QR beda. Ini bukti polymorphism.
    r1 = client.post("/api/qr", json={
        "nama": "A", "jenis": "teks", "data": "afif@example.com",
    })
    r2 = client.post("/api/qr", json={
        "nama": "B", "jenis": "email", "data": "afif@example.com",
    })
    assert r1.json()["konten_qr"] == "afif@example.com"
    assert r2.json()["konten_qr"] == "mailto:afif@example.com"


def test_buat_qr_link_tanpa_skema_auto_https():
    # Link tanpa http(s) -> https:// ditambahkan otomatis, bukan 400.
    r = client.post("/api/qr", json={
        "nama": "Joyoboyo", "jenis": "link", "data": "joyoboyofarm.my.id",
    })
    assert r.status_code == 201
    assert r.json()["konten_qr"] == "https://joyoboyofarm.my.id"
    assert r.json()["valid"] is True


def test_link_hanya_skema_400():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "link", "data": "https://",
    })
    assert r.status_code == 400


def test_buat_qr_wifi_payload():
    r = client.post("/api/qr", json={
        "nama": "WiFi Kost", "jenis": "wifi", "data": "KostAnakBaik",
        "sandi": "rahasia123", "keamanan": "WPA",
    })
    assert r.status_code == 201
    assert r.json()["konten_qr"] == "WIFI:T:WPA;S:KostAnakBaik;P:rahasia123;;"


def test_gambar_endpoint_png():
    r = client.post("/api/qr", json={
        "nama": "T", "jenis": "teks", "data": "Halo QR",
    })
    oid = r.json()["id"]
    g = client.get(f"/api/qr/{oid}/gambar")
    assert g.status_code == 200
    assert g.headers["content-type"] == "image/png"
    assert g.content[:8] == b"\x89PNG\r\n\x1a\n"


def test_validasi_endpoint():
    # Tanpa menyimpan: link tanpa http -> https:// ditambahkan otomatis,
    # jadi valid, konten_qr-nya sudah lengkap. Tetap 200.
    r = client.post("/api/qr/validasi", json={
        "jenis": "link", "data": "www.google.com",
    })
    assert r.status_code == 200
    assert r.json()["valid"] is True
    assert r.json()["konten_qr"] == "https://www.google.com"
    r2 = client.post("/api/qr/validasi", json={
        "jenis": "link", "data": "https://www.google.com",
    })
    assert r2.json()["valid"] is True
    # Validasi entri tersimpan
    c = client.post("/api/qr", json={
        "nama": "W", "jenis": "wifi", "data": "Rumah",
        "sandi": "abc12345", "keamanan": "WPA",
    })
    oid = c.json()["id"]
    v = client.get(f"/api/qr/{oid}/validasi")
    assert v.status_code == 200
    assert v.json()["valid"] is True
    assert v.json()["konten_qr"] == "WIFI:T:WPA;S:Rumah;P:abc12345;;"


def test_jenis_tidak_dikenal_400():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "barcode", "data": "12345",
    })
    assert r.status_code == 400


def test_data_kosong_400():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "teks", "data": "   ",
    })
    assert r.status_code == 400


def test_ukuran_di_luar_batas_400():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "teks", "data": "halo", "ukuran": 25,
    })
    assert r.status_code == 400


def test_warna_bukan_hex_400():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "teks", "data": "halo", "warna": "merah",
    })
    assert r.status_code == 400


def test_wifi_tanpa_sandi_400():
    r = client.post("/api/qr", json={
        "nama": "W", "jenis": "wifi", "data": "Rumah", "keamanan": "WPA",
    })
    assert r.status_code == 400


def test_ukuran_bukan_angka_422():
    r = client.post("/api/qr", json={
        "nama": "X", "jenis": "teks", "data": "halo", "ukuran": "besar",
    })
    assert r.status_code == 422


def test_entri_tidak_ada_404():
    assert client.get("/api/qr/999").status_code == 404
    assert client.get("/api/qr/999/gambar").status_code == 404
    assert client.get("/api/qr/999/validasi").status_code == 404
    assert client.delete("/api/qr/999").status_code == 404


def test_qr_tersimpan_di_database():
    # Buat QR lewat API, lalu baca ulang langsung dari store (SQLite) —
    # datanya harus tetap ada dengan konten yang sama.
    r = client.post("/api/qr", json={
        "nama": "DB", "jenis": "link", "data": "joyoboyofarm.my.id",
    })
    assert r.status_code == 201
    oid = r.json()["id"]
    entri = store.ambil(oid)
    assert entri is not None
    assert entri.kode.payload() == "https://joyoboyofarm.my.id"
    assert len(store.semua()) == 1


def test_daftar_filter_dan_hapus():
    client.post("/api/qr", json={"nama": "L", "jenis": "link",
                             "data": "https://example.com"})
    client.post("/api/qr", json={"nama": "T", "jenis": "teks", "data": "halo"})
    assert len(client.get("/api/qr").json()) == 2
    assert len(client.get("/api/qr?jenis=link").json()) == 1
    r = client.delete("/api/qr/1")
    assert r.status_code == 200
    assert len(client.get("/api/qr").json()) == 1
