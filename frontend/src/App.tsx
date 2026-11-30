import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { api, API_URL, type ApiError, type EntriQr } from './api'
import QrForm from './components/QrForm'
import QrResult from './components/QrResult'
import QrList from './components/QrList'

export default function App() {
  const pathname = window.location.pathname
  const bukanBeranda = pathname !== '/' && pathname !== '' && pathname !== '/index.html'
  const [daftar, setDaftar] = useState<EntriQr[]>([])
  const [terpilih, setTerpilih] = useState<EntriQr | null>(null)
  const [backendHidup, setBackendHidup] = useState<boolean | null>(null)
  const [errorGlobal, setErrorGlobal] = useState('')
  const [ukuranUnduhan, setUkuranUnduhan] = useState(512)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  function notify(pesan: string) {
    setToast(pesan)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }

  async function muatDaftar() {
    try {
      setDaftar(await api.daftarQr())
    } catch (err) {
      setErrorGlobal((err as ApiError).pesan)
    }
  }

  useEffect(() => {
    if (bukanBeranda) return
    api.cekBackend()
      .then(() => setBackendHidup(true))
      .catch(() => setBackendHidup(false))
    muatDaftar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function setelahBuat(entri: EntriQr) {
    setErrorGlobal('')
    setTerpilih(entri)
    setDaftar((lama) => [entri, ...lama.filter((e) => e.id !== entri.id)])
  }

  function setelahHapus(id: number) {
    setTerpilih((lama) => (lama?.id === id ? null : lama))
    setDaftar((lama) => lama.filter((e) => e.id !== id))
  }

  function setelahSemuaHapus() {
    setTerpilih(null)
    setDaftar([])
  }

  async function pilihEntri(entri: EntriQr) {
    setErrorGlobal('')
    try {
      setTerpilih(await api.detailQr(entri.id))
    } catch (err) {
      setErrorGlobal((err as ApiError).pesan)
    }
  }

  if (bukanBeranda) {
    return (
      <div className="wrap">
        <svg className="deco spin" style={{ top: 6, right: '4%' }} width="44" height="44" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z" fill="#FFE566" stroke="#111" strokeWidth="1.5" />
        </svg>
        <svg className="deco floaty" style={{ top: 120, left: -14, '--rot': '-8deg' } as CSSProperties} width="58" height="58" viewBox="0 0 80 80" aria-hidden="true">
          <path d="M40 5 C55 5,75 20,75 40 C75 60,60 75,40 75 C20 75,5 60,5 40 C5 20,25 5,40 5Z" fill="#F9A8B8" />
        </svg>
        <main className="notfound">
          <div className="card notfound-card">
            <span className="tag tag-coral">error 404</span>
            <p className="notfound-code">404</p>
            <h1>halaman tidak ditemukan</h1>
            <p className="notfound-text">alamat yang kamu buka tidak ada di aplikasi ini — mungkin salah ketik, atau halamannya sudah dihapus.</p>
            <p><code className="notfound-path">{pathname}</code></p>
            <a className="btn btn-pill" href="/">kembali ke beranda</a>
          </div>
        </main>
        <footer>qr generator — bikin qr code semudah ngetik.</footer>
      </div>
    )
  }

  return (
    <div className="wrap">
      <svg className="deco spin" style={{ top: 6, right: '4%' }} width="44" height="44" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z" fill="#FFE566" stroke="#111" strokeWidth="1.5" />
      </svg>
      <svg className="deco floaty" style={{ top: 120, left: -14, '--rot': '-8deg' } as CSSProperties} width="58" height="58" viewBox="0 0 80 80" aria-hidden="true">
        <path d="M40 5 C55 5,75 20,75 40 C75 60,60 75,40 75 C20 75,5 60,5 40 C5 20,25 5,40 5Z" fill="#F9A8B8" />
      </svg>
      <svg className="deco" style={{ top: 230, right: -8 }} width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z" fill="#4ECDC4" stroke="#111" strokeWidth="1.5" />
      </svg>

      <header className="hero">
        <span className="hero-badge">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z" />
          </svg>
          generator qr beneran, langsung dari browser
        </span>
        <h1>bikin <span className="hl-coral">qr code</span><br />semudah <span className="hl-teal">ngetik.</span></h1>
        <p className="hero-sub">pilih jenisnya — link, teks, wifi, atau email — isi datanya, lalu klik generate. qr-nya asli, bisa langsung di-scan dan diunduh sebagai png.</p>
        <span className="hero-note">tinggal isi, klik, scan! ✦</span>
      </header>

      {backendHidup === false && (
        <div className="error-box show error-box-global" role="alert">
          backend tidak terjangkau — frontend jalan, tapi FastAPI tidak menjawab di {API_URL}.
          Jalankan dulu backendnya: <code>uvicorn app.main:app --reload</code> di folder proyek,
          atau <code>docker compose up</code>. Sampai backend hidup, form dan daftar di bawah tidak bisa dipakai.
        </div>
      )}

      {errorGlobal && (
        <div className="error-box show error-box-global" role="alert">{errorGlobal}</div>
      )}

      <main className="grid">
        <QrForm
          onBuat={setelahBuat}
          notify={notify}
          ukuranUnduhan={ukuranUnduhan}
          onUkuranUnduhan={setUkuranUnduhan}
        />
        <QrResult
          entri={terpilih}
          onError={(err) => setErrorGlobal(err.pesan)}
          notify={notify}
          ukuranUnduhan={ukuranUnduhan}
        />
      </main>

      <QrList
        daftar={daftar}
        onPilih={pilihEntri}
        onHapus={setelahHapus}
        onSemuaHapus={setelahSemuaHapus}
        onError={(err) => setErrorGlobal(err.pesan)}
        notify={notify}
        ukuranUnduhan={ukuranUnduhan}
      />

      <footer>
        qr dibuat oleh backend fastapi — datanya dikirim ke backend di {API_URL} dan
        tersimpan di sana selama server jalan.<br />
        daftar di atas dimuat dari backend, bukan dari browser ini saja.
      </footer>

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  )
}
