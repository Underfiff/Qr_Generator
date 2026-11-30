import { useEffect, useState } from 'react'
import { api, unduhPng, type ApiError, type EntriQr, type ValidasiHasil } from '../api'

// Kartu hasil Space 1:1: kartu lavender, bintang di pojok, kepala
// "2. hasilnya" + tag jenis, frame putih (empty state berikon kuning atau
// gambar QR 264px + label + kotak payload), lalu 2 tombol aksi:
// "unduh png" (teal) dan "salin isi" (ghost).
// Gambar PNG-nya dari backend: base64 dari POST /qr, atau
// GET /qr/{id}/gambar kalau base64 kosong. Unduhan di-rescale ke
// "ukuran unduhan" yang dipilih di form (256/512/1024 px).
// Baris validasi kecil di bawah payload diambil dari
// GET /qr/{id}/validasi — Space tidak punya baris ini, tapi endpoint
// validasi harus tetap dipakai dan hasilnya harus kelihatan.
const TAG_KELAS: Record<string, string> = {
  link: 'tag-coral',
  teks: 'tag-purple',
  wifi: 'tag-teal',
  email: 'tag-pink',
}

interface Props {
  entri: EntriQr | null
  onError: (err: ApiError) => void
  notify: (pesan: string) => void
  ukuranUnduhan: number
}

export default function QrResult({ entri, onError, notify, ukuranUnduhan }: Props) {
  const [tersalin, setTersalin] = useState(false)
  const [validasi, setValidasi] = useState<ValidasiHasil | null>(null)

  useEffect(() => {
    setValidasi(null)
    if (!entri) return
    let batal = false
    api.validasiQr(entri.id)
      .then((hasil) => { if (!batal) setValidasi(hasil) })
      .catch(() => { /* biarkan baris validasi memakai data dari entri */ })
    return () => { batal = true }
  }, [entri])

  const qr = entri
  const srcGambar = qr
    ? (qr.gambar_base64 ? `data:image/png;base64,${qr.gambar_base64}` : api.urlGambar(qr.id))
    : ''

  async function salinPayload() {
    if (!qr) return
    try {
      await navigator.clipboard.writeText(qr.konten_qr)
      setTersalin(true)
      setTimeout(() => setTersalin(false), 2000)
      notify('isi qr tersalin ke clipboard')
    } catch {
      onError({ status: null, pesan: 'Tidak bisa menyalin — browser memblokir clipboard.' })
    }
  }

  async function unduh() {
    if (!qr) return
    try {
      const aman = qr.nama.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'qr'
      await unduhPng(srcGambar, `qr-${aman}.png`, ukuranUnduhan)
      notify(`png terunduh — ${ukuranUnduhan}×${ukuranUnduhan} px`)
    } catch {
      notify('gagal membuat png, coba lagi ya.')
    }
  }

  return (
    <section className="card result-card" aria-label="hasil qr">
      <svg className="deco spin" style={{ top: -16, right: -12 }} width="38" height="38" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z" fill="#FFE566" stroke="#111" strokeWidth="1.5" />
      </svg>
      <div className="result-head">
        <h2>2. hasilnya</h2>
        {qr && <span className={`tag ${TAG_KELAS[qr.jenis] ?? ''}`}>{qr.jenis}</span>}
      </div>
      <div className="result-frame">
        {!qr && (
          <div className="result-empty">
            <div className="big-qr-icon">
              <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z" /></svg>
            </div>
            <p>qr kamu bakal muncul di sini.<br />isi form di sebelah, lalu klik <strong>generate qr</strong>.</p>
          </div>
        )}
        {qr && (
          <>
            <img className="qr-img" src={srcGambar} alt={`Kode QR ${qr.nama}`} style={{ width: 264, height: 264 }} />
            <div className="result-meta">
              <p className="r-label">{qr.nama}</p>
              <div className="payload-box">{qr.konten_qr}</div>
              <p className="validasi-line">
                validasi: {(validasi ? validasi.valid : qr.valid)
                  ? <span className="valid">valid ✓</span>
                  : <span className="tidak-valid">tidak valid ✗</span>}
                {' — '}{validasi ? validasi.alasan : qr.alasan_validasi}
              </p>
            </div>
          </>
        )}
      </div>
      <div className="result-actions">
        <button type="button" className="btn btn-teal" onClick={unduh} disabled={!qr}>
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></svg>
          unduh png
        </button>
        <button type="button" className="btn btn-ghost" onClick={salinPayload} disabled={!qr}>
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
          {tersalin ? 'tersalin!' : 'salin isi'}
        </button>
      </div>
    </section>
  )
}
