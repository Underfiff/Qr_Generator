import { api, type EntriQr } from '../api'

const FILTER: Array<{ kode: string; label: string }> = [
  { kode: '', label: 'semua' },
  { kode: 'link', label: 'link' },
  { kode: 'teks', label: 'teks' },
  { kode: 'wifi', label: 'wifi' },
  { kode: 'email', label: 'email' },
]

interface Props {
  daftar: EntriQr[]
  filter: string
  terpilihId: number | null
  onFilter: (jenis: string) => void
  onPilih: (entri: EntriQr) => void
}

export default function QrList({ daftar, filter, terpilihId, onFilter, onPilih }: Props) {
  return (
    <div className="card card-flat">
      <h2>qr yang sudah dibuat</h2>
      <p>Klik salah satu untuk melihat gambar + detailnya.</p>

      <div className="filter-row" role="group" aria-label="Filter jenis">
        {FILTER.map((f) => (
          <button
            key={f.kode}
            type="button"
            className={`btn btn-ghost ${filter === f.kode ? 'aktif' : ''}`}
            onClick={() => onFilter(f.kode)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {daftar.length === 0 ? (
        <p className="kosong">Belum ada QR di daftar ini. Buat QR pertama dari form di atas.</p>
      ) : (
        <ul className="daftar">
          {daftar.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                className={`item-qr ${terpilihId === e.id ? 'terpilih' : ''}`}
                onClick={() => onPilih(e)}
              >
                <img
                  src={e.gambar_base64 ? `data:image/png;base64,${e.gambar_base64}` : api.urlGambar(e.id)}
                  alt=""
                />
                <span className="meta">
                  <b>{e.nama}</b>
                  <span>{e.jenis} · {e.konten_qr}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
