import { useEffect, useState } from 'react'
import { api, API_URL, type ApiError, type EntriQr, type JenisInfo } from './api'
import QrForm from './components/QrForm'
import QrResult from './components/QrResult'
import QrList from './components/QrList'

function Bintang({ warna, gaya }: { warna: string; gaya: React.CSSProperties }) {
  return (
    <svg className="deco putar" style={gaya} width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z"
        fill={warna} stroke="#111" strokeWidth="1.5" />
    </svg>
  )
}

export default function App() {
  const [jenisInfo, setJenisInfo] = useState<JenisInfo[]>([])
  const [daftar, setDaftar] = useState<EntriQr[]>([])
  const [terpilih, setTerpilih] = useState<EntriQr | null>(null)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [backendHidup, setBackendHidup] = useState<boolean | null>(null)

  async function muatDaftar(jenis = filter) {
    try {
      setDaftar(await api.daftarQr(jenis || undefined))
    } catch (err) {
      setError(err as ApiError)
    }
  }

  useEffect(() => {
    // Cek backend + muat jenis dan daftar saat halaman dibuka.
    // Kalau backend mati, tampilkan kotak "backend tidak terjangkau"
    // — jangan pura-pura data kosong.
    api.cekBackend()
      .then(() => setBackendHidup(true))
      .catch(() => setBackendHidup(false))
    api.daftarJenis().then(setJenisInfo).catch((err: ApiError) => setError(err))
    muatDaftar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function gantiFilter(jenis: string) {
    setFilter(jenis)
    setError(null)
    muatDaftar(jenis)
  }

  function setelahBuat(entri: EntriQr) {
    setError(null)
    setTerpilih(entri)
    setDaftar((lama) => [entri, ...lama.filter((e) => e.id !== entri.id)])
  }

  function setelahHapus(id: number) {
    setTerpilih((lama) => (lama?.id === id ? null : lama))
    setDaftar((lama) => lama.filter((e) => e.id !== id))
  }

  async function pilihEntri(entri: EntriQr) {
    setError(null)
    try {
      setTerpilih(await api.detailQr(entri.id))
    } catch (err) {
      setError(err as ApiError)
    }
  }

  return (
    <div className="app">
      <nav className="nav">
        <span className="logo">
          <span className="icon-box">▦</span>
          qr generator
        </span>
        <span className={`status ${backendHidup === true ? 'ok' : backendHidup === false ? 'gagal' : ''}`}>
          {backendHidup === null && 'lagi cek backend...'}
          {backendHidup === true && '● backend terhubung'}
          {backendHidup === false && '● backend tidak terjangkau'}
        </span>
      </nav>

      <header className="hero">
        <Bintang warna="#FFE566" gaya={{ top: 24, right: 40 }} />
        <Bintang warna="#F9A8B8" gaya={{ top: 90, right: 180, width: 20, height: 20 }} />
        <span className="tag tag-isi">fastapi + react + docker</span>
        <h1>buat kode qr, scan langsung jalan</h1>
        <p>
          Link, teks, WiFi, atau email — jenisnya menentukan isi QR.
          WiFi langsung nyambung pas di-scan, link langsung buka browser.
          QR dibuat beneran oleh backend, tanpa API luar.
        </p>
      </header>

      {backendHidup === false && (
        <div className="kotak-error" role="alert">
          <strong>backend tidak terjangkau</strong>
          <p>
            Frontend jalan, tapi FastAPI tidak menjawab di {API_URL}.
            Jalankan dulu backendnya: <code>uvicorn app.main:app --reload</code> di
            folder proyek, atau <code>docker compose up</code>. Sampai backend hidup,
            form dan daftar di bawah tidak bisa dipakai.
          </p>
        </div>
      )}

      {error && (
        <div className="kotak-error" role="alert">
          <strong>ada error {error.status ? `(HTTP ${error.status})` : ''}</strong>
          <p>{error.pesan}</p>
          <div className="aksi">
            <button className="btn btn-ghost" type="button" onClick={() => setError(null)}>
              tutup
            </button>
          </div>
        </div>
      )}

      <main className="grid">
        <QrForm
          jenisInfo={jenisInfo}
          onBuat={setelahBuat}
          onError={setError}
        />
        <QrResult entri={terpilih} onError={setError} onHapus={setelahHapus} />
      </main>

      <section style={{ marginTop: 24 }}>
        <QrList
          daftar={daftar}
          filter={filter}
          terpilihId={terpilih?.id ?? null}
          onFilter={gantiFilter}
          onPilih={pilihEntri}
        />
      </section>

      <footer style={{ marginTop: 32 }}>
        <div className="card card-kuning">
          <h3>cara pakainya</h3>
          <p>
            1) Isi form dan klik “buat qr”. 2) Scan gambarnya pakai HP — WiFi langsung
            nyambung, link langsung buka. 3) Klik QR di daftar untuk detail, validasi,
            atau hapus. API-nya bisa dicoba langsung di <code>{API_URL}/docs</code> (Swagger UI).
          </p>
        </div>
      </footer>
    </div>
  )
}
