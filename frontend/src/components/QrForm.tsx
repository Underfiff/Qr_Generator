import { useState, type FormEvent } from 'react'
import { api, type ApiError, type EntriQr, type JenisInfo, type JenisQr } from '../api'

// Label + placeholder + contoh payload per jenis.
// Payload-nya dibuat backend (payload()/validasi() di app/models.py):
// link = URL apa adanya, teks = teks biasa,
// wifi = WIFI:T:WPA;S:SSID;P:sandi;;, email = mailto:alamat.
// TIDAK ada gambar/logo di dalam QR — jenis hanya menentukan format isi.
const KONFIG: Record<JenisQr, { label: string; labelData: string; placeholder: string; hint: string }> = {
  link: { label: 'link', labelData: 'URL website', placeholder: 'https://www.google.com', hint: 'Harus diawali http:// atau https://. Pas di-scan, HP langsung buka browser.' },
  teks: { label: 'teks', labelData: 'Teks', placeholder: 'Halo, ini QR teks!', hint: 'Teks apa saja. Pas di-scan, HP menampilkan teksnya.' },
  wifi: { label: 'wifi', labelData: 'Nama WiFi (SSID)', placeholder: 'KostAnakBaik', hint: 'Pas di-scan, HP langsung menawarkan nyambung ke WiFi ini tanpa ketik sandi.' },
  email: { label: 'email', labelData: 'Alamat email', placeholder: 'afif@example.com', hint: 'Pas di-scan, HP langsung buka aplikasi email ke alamat ini.' },
}

interface Props {
  jenisInfo: JenisInfo[]
  onBuat: (entri: EntriQr) => void
  onError: (err: ApiError) => void
}

export default function QrForm({ jenisInfo, onBuat, onError }: Props) {
  const [jenis, setJenis] = useState<JenisQr>('link')
  const [nama, setNama] = useState('')
  const [data, setData] = useState('')
  const [sandi, setSandi] = useState('')
  const [keamanan, setKeamanan] = useState('WPA')
  const [ukuran, setUkuran] = useState(10)
  const [warna, setWarna] = useState('#000000')
  const [warnaLatar, setWarnaLatar] = useState('#ffffff')
  const [lagiKirim, setLagiKirim] = useState(false)

  const info = jenisInfo.find((j) => j.kode === jenis)
  const cfg = KONFIG[jenis]

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setLagiKirim(true)
    try {
      const entri = await api.buatQr({
        nama,
        jenis,
        data,
        ukuran,
        warna,
        warna_latar: warnaLatar,
        // sandi + keamanan hanya dipakai backend untuk jenis wifi;
        // jenis lain mengabaikannya.
        sandi: jenis === 'wifi' ? sandi : undefined,
        keamanan: jenis === 'wifi' ? keamanan : undefined,
      })
      onBuat(entri)
    } catch (err) {
      onError(err as ApiError)
    } finally {
      setLagiKirim(false)
    }
  }

  return (
    <form className="card" onSubmit={kirim}>
      <h2>buat qr baru</h2>
      <p>Pilih jenis dulu — jenis menentukan format isi QR-nya.</p>

      <div className="pilihan-jenis" role="group" aria-label="Jenis QR">
        {(Object.keys(KONFIG) as JenisQr[]).map((j) => (
          <button
            key={j}
            type="button"
            className={`btn btn-ghost ${jenis === j ? 'aktif' : ''}`}
            onClick={() => setJenis(j)}
          >
            {KONFIG[j].label}
          </button>
        ))}
      </div>

      <label htmlFor="nama">nama / label</label>
      <input
        id="nama" className="input" value={nama} required
        onChange={(e) => setNama(e.target.value)}
        placeholder="contoh: Google"
      />

      <label htmlFor="data">{cfg.labelData}</label>
      {jenis === 'teks' ? (
        <textarea id="data" className="input" rows={3} value={data} required
          onChange={(e) => setData(e.target.value)} placeholder={cfg.placeholder} />
      ) : (
        <input id="data" className="input" value={data} required
          onChange={(e) => setData(e.target.value)} placeholder={cfg.placeholder} />
      )}
      <div className="hint">{cfg.hint}</div>

      {jenis === 'wifi' && (
        <>
          <div className="baris">
            <div>
              <label htmlFor="keamanan">keamanan wifi</label>
              <select id="keamanan" className="input" value={keamanan}
                onChange={(e) => setKeamanan(e.target.value)}>
                <option value="WPA">WPA</option>
                <option value="WEP">WEP</option>
                <option value="nopass">tanpa sandi (nopass)</option>
              </select>
            </div>
            <div>
              <label htmlFor="sandi">sandi wifi</label>
              <input id="sandi" className="input" type="password" value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                placeholder="rahasia123" disabled={keamanan === 'nopass'} />
            </div>
          </div>
          <div className="hint">WPA / WEP wajib diisi sandi. Tanpa sandi, pilih nopass.</div>
        </>
      )}

      <div className="baris">
        <div>
          <label htmlFor="ukuran">ukuran (1–20)</label>
          <input id="ukuran" className="input" type="number" min={1} max={20}
            value={ukuran} onChange={(e) => setUkuran(Number(e.target.value))} />
        </div>
        <div>
          <label htmlFor="warna">warna qr</label>
          <div className="warna-row">
            <input id="warna" className="input" type="color" value={warna}
              onChange={(e) => setWarna(e.target.value)} />
            <code>{warna}</code>
          </div>
        </div>
      </div>

      <label htmlFor="warnaLatar">warna latar</label>
      <div className="warna-row">
        <input id="warnaLatar" className="input" type="color" value={warnaLatar}
          onChange={(e) => setWarnaLatar(e.target.value)} />
        <code>{warnaLatar}</code>
      </div>

      {info && (
        <div className="contoh">
          contoh {info.kode}: <code>{info.konten_qr_contoh}</code>
          <br />{info.deskripsi}
        </div>
      )}

      <div className="aksi">
        <button className="btn btn-pill" type="submit" disabled={lagiKirim}>
          {lagiKirim ? 'lagi dibuat...' : 'buat qr'}
        </button>
      </div>
    </form>
  )
}
