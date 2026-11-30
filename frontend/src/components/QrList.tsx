import type { CSSProperties } from 'react'
import { api, fmtWaktu, unduhPng, type ApiError, type EntriQr } from '../api'

// Riwayat Space 1:1: judul "qr yang sudah dibuat" + hitungan Caveat,
// tombol "hapus semua", empty state garis putus-putus, dan grid kartu
// (miring -0.6deg / 0.6deg) berisi thumbnail, tag jenis + jam,
// label, payload (maks 2 baris), tombol unduh + hapus per item.
// Space tidak punya filter jenis dan tidak punya highlight item
// terpilih — keduanya dihapus. Klik thumbnail/label tetap membuka
// detailnya di kartu hasil (GET /qr/{id}), karena aplikasi React ini
// butuh cara menampilkan detail; itu satu-satunya perilaku tambahan.
const TAG_KELAS: Record<string, string> = {
  link: 'tag-coral',
  teks: 'tag-purple',
  wifi: 'tag-teal',
  email: 'tag-pink',
}

interface Props {
  daftar: EntriQr[]
  onPilih: (entri: EntriQr) => void
  onHapus: (id: number) => void
  onSemuaHapus: () => void
  onError: (err: ApiError) => void
  notify: (pesan: string) => void
  ukuranUnduhan: number
}

export default function QrList({ daftar, onPilih, onHapus, onSemuaHapus, onError, notify, ukuranUnduhan }: Props) {
  function srcGambar(e: EntriQr): string {
    return e.gambar_base64 ? `data:image/png;base64,${e.gambar_base64}` : api.urlGambar(e.id)
  }

  function namaFile(e: EntriQr): string {
    const aman = e.nama.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'qr'
    return `qr-${aman}.png`
  }

  async function unduhItem(e: EntriQr) {
    try {
      await unduhPng(srcGambar(e), namaFile(e), ukuranUnduhan)
      notify(`png terunduh — ${ukuranUnduhan}×${ukuranUnduhan} px`)
    } catch {
      notify('gagal membuat png, coba lagi ya.')
    }
  }

  async function hapusItem(e: EntriQr) {
    try {
      await api.hapusQr(e.id)
      onHapus(e.id)
      notify('qr dihapus dari daftar')
    } catch (err) {
      onError(err as ApiError)
    }
  }

  async function hapusSemua() {
    try {
      for (const e of daftar) {
        await api.hapusQr(e.id)
      }
      onSemuaHapus()
      notify('semua qr di daftar sudah dihapus')
    } catch (err) {
      onError(err as ApiError)
    }
  }

  return (
    <section className="history-section" aria-label="daftar qr yang sudah dibuat">
      <svg className="deco floaty" style={{ top: -24, right: '12%', '--rot': '10deg' } as CSSProperties} width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2 L17.5 14.5 L30 16 L17.5 17.5 L16 30 L14.5 17.5 L2 16 L14.5 14.5 Z" fill="#F9A8B8" stroke="#111" strokeWidth="1.5" />
      </svg>
      <div className="history-head">
        <h2>qr yang sudah dibuat <span className="history-count">{daftar.length ? `— ${daftar.length} qr` : ''}</span></h2>
        {daftar.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={hapusSemua}>hapus semua</button>
        )}
      </div>
      {daftar.length === 0 ? (
        <div className="empty-state">
          <strong>belum ada qr nih</strong>
          qr pertama kamu bakal nongol di sini lengkap sama tombol unduhnya.
        </div>
      ) : (
        <div className="history-grid">
          {daftar.map((e) => (
            <article className="hist-card" key={e.id}>
              <div className="hist-thumb" onClick={() => onPilih(e)} role="button" tabIndex={0}
                onKeyDown={(ev) => { if (ev.key === 'Enter') onPilih(e) }}>
                <img src={srcGambar(e)} alt={`qr code ${e.nama}`} />
              </div>
              <div className="hist-top">
                <span className={`tag ${TAG_KELAS[e.jenis] ?? ''}`}>{e.jenis}</span>
                <span className="hist-time" style={{ margin: 0 }}>{fmtWaktu(e.dibuat_pada)}</span>
              </div>
              <p className="hist-label" onClick={() => onPilih(e)}>{e.nama}</p>
              <p className="hist-payload">{e.konten_qr}</p>
              <div className="hist-actions">
                <button type="button" className="btn btn-teal btn-sm" onClick={() => unduhItem(e)}>
                  <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></svg>
                  unduh
                </button>
                <button type="button" className="btn btn-sm btn-danger" aria-label={`hapus qr ${e.nama}`} onClick={() => hapusItem(e)}>
                  <svg viewBox="0 0 24 24"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
