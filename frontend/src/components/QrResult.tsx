import { useState } from 'react'
import { api, type ApiError, type EntriQr, type ValidasiHasil } from '../api'

interface Props {
  entri: EntriQr | null
  onError: (err: ApiError) => void
  onHapus: (id: number) => void
}

export default function QrResult({ entri, onError, onHapus }: Props) {
  const [tersalin, setTersalin] = useState(false)
  const [validasi, setValidasi] = useState<ValidasiHasil | null>(null)
  const [lagiValidasi, setLagiValidasi] = useState(false)
  const [lagiHapus, setLagiHapus] = useState(false)

  if (!entri) {
    return (
      <div className="card card-flat">
        <h2>hasil qr</h2>
        <p>Belum ada QR yang dibuat. Isi form di sebelah kiri, lalu klik “buat qr” — gambar PNG-nya muncul di sini.</p>
      </div>
    )
  }
  const qr = entri

  // Gambar PNG-nya dari backend: base64 dari POST /qr,
  // atau GET /qr/{id}/gambar kalau base64 kosong.
  const srcGambar = qr.gambar_base64
    ? `data:image/png;base64,${qr.gambar_base64}`
    : api.urlGambar(qr.id)

  async function salinPayload() {
    try {
      await navigator.clipboard.writeText(qr.konten_qr)
      setTersalin(true)
      setTimeout(() => setTersalin(false), 2000)
    } catch {
      onError({ status: null, pesan: 'Tidak bisa menyalin — browser memblokir clipboard.' })
    }
  }

  function unduhPng() {
    const a = document.createElement('a')
    a.href = srcGambar
    a.download = `qr-${qr.jenis}-${qr.id}.png`
    a.click()
  }

  async function cekValidasi() {
    setLagiValidasi(true)
    try {
      setValidasi(await api.validasiQr(qr.id))
    } catch (err) {
      onError(err as ApiError)
    } finally {
      setLagiValidasi(false)
    }
  }

  async function hapus() {
    if (!window.confirm(`Hapus QR "${qr.nama}"?`)) return
    setLagiHapus(true)
    try {
      await api.hapusQr(qr.id)
      onHapus(qr.id)
    } catch (err) {
      onError(err as ApiError)
    } finally {
      setLagiHapus(false)
    }
  }

  return (
    <div className="card card-lavender">
      <span className={`tag tag-${qr.jenis}`}>{qr.jenis}</span>
      <h2 style={{ marginTop: 12 }}>{qr.nama}</h2>
      <p>{qr.deskripsi} Dibuat {qr.dibuat_pada}. Ukuran file {qr.ukuran_bytes} byte.</p>

      <div className="hasil-gambar">
        <img src={srcGambar} alt={`Kode QR ${qr.nama}`} />
      </div>

      <label>isi qr (konten_qr)</label>
      <div className="payload">{qr.konten_qr}</div>

      <div className="aksi">
        <button className="btn" type="button" onClick={unduhPng}>unduh png</button>
        <button className="btn btn-teal" type="button" onClick={salinPayload}>
          {tersalin ? 'tersalin!' : 'salin isi'}
        </button>
        <button className="btn btn-ungu" type="button" onClick={cekValidasi} disabled={lagiValidasi}>
          {lagiValidasi ? 'lagi dicek...' : 'cek validasi'}
        </button>
        <button className="btn btn-ghost" type="button" onClick={hapus} disabled={lagiHapus}>
          {lagiHapus ? 'lagi dihapus...' : 'hapus'}
        </button>
      </div>

      {validasi && (
        <div className="detail-valid">
          validasi: {validasi.valid
            ? <span className="valid">valid ✓</span>
            : <span className="tidak-valid">tidak valid ✗</span>}
          {' — '}{validasi.alasan}
        </div>
      )}
      {!validasi && (
        <div className="detail-valid">
          status dari backend: {qr.valid ? 'valid ✓' : 'tidak valid ✗'} — {qr.alasan_validasi}
        </div>
      )}
    </div>
  )
}
