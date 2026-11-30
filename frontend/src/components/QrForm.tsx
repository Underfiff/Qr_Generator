import { useState, type FormEvent, type ReactElement } from 'react'
import { api, type ApiError, type EntriQr, type JenisQr } from '../api'

// Form ini meniru Space 1:1: judul "1. isi datanya", type-grid 4 tombol
// berikon, field per jenis, swatch warna QR, select "ukuran unduhan",
// tombol "generate qr". Payload-nya tetap dibuat backend
// (payload()/validasi() di app/models.py): link = URL apa adanya,
// teks = teks biasa, wifi = WIFI:T:WPA;S:SSID;P:sandi;;, email = mailto:alamat.
// TIDAK ada gambar/logo di dalam QR — jenis hanya menentukan format isi.
//
// Dua kontrol Space yang TIDAK dibawa ke sini (sengaja, bukan kelupaan):
// - email subjek + isi pesan, dan wifi "jaringan tersembunyi": payload
//   backend tidak punya field itu — KodeQREmail.payload() = mailto:alamat
//   saja (data harus lolos regex email), dan payload WiFi tidak punya
//   H:true. Kalau field itu dikirim, POST /qr akan 400.
// - warna latar: Space tidak punya kontrolnya; selalu dikirim #FFFFFF.
// - ukuran 1-20 (box size backend) diganti select "ukuran unduhan"
//   256/512/1024 seperti Space; backend selalu dikirimi ukuran 10
//   (default), dan PNG hasil unduhan di-rescale ke ukuran yang dipilih
//   (lihat unduhPng di api.ts).
const JENIS: Array<{ kode: JenisQr; warnaBox: string; ikon: ReactElement }> = [
  {
    kode: 'link',
    warnaBox: 'bg-coral',
    ikon: (
      <svg viewBox="0 0 24 24">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
  },
  {
    kode: 'teks',
    warnaBox: 'bg-purple',
    ikon: (
      <svg viewBox="0 0 24 24">
        <path d="M4 7V5h16v2" />
        <path d="M12 5v14" />
        <path d="M9 19h6" />
      </svg>
    ),
  },
  {
    kode: 'wifi',
    warnaBox: 'bg-teal',
    ikon: (
      <svg viewBox="0 0 24 24">
        <path d="M2 9a15 15 0 0 1 20 0" />
        <path d="M5.5 12.5a10 10 0 0 1 13 0" />
        <path d="M9 16a5 5 0 0 1 6 0" />
        <path d="M12 19.5h.01" />
      </svg>
    ),
  },
  {
    kode: 'email',
    warnaBox: 'bg-pink',
    ikon: (
      <svg viewBox="0 0 24 24">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 6L2 7" />
      </svg>
    ),
  },
]

const WARNA_QR = ['#111111', '#E8635A', '#7B6CF6', '#0E7C74', '#B03A32']

interface Props {
  onBuat: (entri: EntriQr) => void
  notify: (pesan: string) => void
  ukuranUnduhan: number
  onUkuranUnduhan: (ukuran: number) => void
}

export default function QrForm({ onBuat, notify, ukuranUnduhan, onUkuranUnduhan }: Props) {
  const [jenis, setJenis] = useState<JenisQr>('link')
  const [nama, setNama] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [teksIsi, setTeksIsi] = useState('')
  const [wifiSsid, setWifiSsid] = useState('')
  const [wifiPass, setWifiPass] = useState('')
  const [wifiEnc, setWifiEnc] = useState('WPA')
  const [emailTo, setEmailTo] = useState('')
  const [warna, setWarna] = useState('#111111')
  const [error, setError] = useState('')
  const [invalidId, setInvalidId] = useState('')
  const [lagiKirim, setLagiKirim] = useState(false)

  function tampilError(pesan: string, fieldId: string) {
    setError(pesan)
    setInvalidId(fieldId)
    document.getElementById(fieldId)?.focus()
  }

  // Label otomatis persis seperti Space kalau "nama qr" dikosongkan.
  function labelOtomatis(data: string): string {
    if (nama.trim()) return nama.trim()
    if (jenis === 'link') return data.replace(/^https?:\/\//i, '').split('/')[0]
    if (jenis === 'teks') return data.trim().length > 34 ? data.trim().slice(0, 34) + '…' : data.trim()
    if (jenis === 'wifi') return 'wifi: ' + data.trim()
    return 'email: ' + data.trim()
  }

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInvalidId('')

    // Validasi sisi klien — pesan dan aturannya sama seperti Space.
    let data = ''
    if (jenis === 'link') {
      data = linkUrl.trim()
      if (!data) { tampilError('link-nya masih kosong — isi dulu alamat link-nya ya.', 'linkUrl'); return }
      if (!/^https?:\/\//i.test(data)) { tampilError('link harus diawali http:// atau https:// — contoh: https://google.com', 'linkUrl'); return }
      if (/\s/.test(data)) { tampilError('link tidak boleh mengandung spasi.', 'linkUrl'); return }
    } else if (jenis === 'teks') {
      data = teksIsi
      if (!data.trim()) { tampilError('teksnya masih kosong — tulis sesuatu dulu ya.', 'teksIsi'); return }
    } else if (jenis === 'wifi') {
      data = wifiSsid.trim()
      if (!data) { tampilError('nama wifi (ssid) wajib diisi.', 'wifiSsid'); return }
      if (wifiEnc !== 'nopass' && !wifiPass) { tampilError('kata sandi wifi wajib diisi — atau pilih keamanan "tanpa sandi".', 'wifiPass'); return }
    } else {
      data = emailTo.trim()
      if (!data) { tampilError('alamat email tujuan wajib diisi.', 'emailTo'); return }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data)) { tampilError('format email-nya belum valid — contoh: nama@email.com', 'emailTo'); return }
    }

    setLagiKirim(true)
    try {
      const entri = await api.buatQr({
        nama: labelOtomatis(data),
        jenis,
        data,
        ukuran: 10,
        warna,
        warna_latar: '#FFFFFF',
        sandi: jenis === 'wifi' ? wifiPass : undefined,
        keamanan: jenis === 'wifi' ? wifiEnc : undefined,
      })
      onBuat(entri)
      notify('qr berhasil dibuat!')
    } catch (err) {
      const apiErr = err as ApiError
      setError(apiErr.pesan)
      setInvalidId('')
    } finally {
      setLagiKirim(false)
    }
  }

  const inputKelas = (id: string) => `input${invalidId === id ? ' invalid' : ''}`

  return (
    <section className="card" aria-label="form qr">
      <h2>1. isi datanya</h2>
      <p className="card-sub">jenis qr menentukan format isinya. wifi misalnya, langsung nyambung pas di-scan.</p>

      <div className="type-grid" role="group" aria-label="jenis qr">
        {JENIS.map((j) => (
          <button
            key={j.kode}
            type="button"
            className="type-btn"
            aria-pressed={jenis === j.kode}
            onClick={() => { setJenis(j.kode); setError(''); setInvalidId('') }}
          >
            <span className={`icon-box ${j.warnaBox}`}>{j.ikon}</span>
            {j.kode}
          </button>
        ))}
      </div>

      <div className={`error-box${error ? ' show' : ''}`} role="alert">{error}</div>

      <form onSubmit={kirim} noValidate>
        {jenis === 'link' && (
          <>
            <div className="field">
              <label htmlFor="linkUrl">alamat link</label>
              <input className={inputKelas('linkUrl')} id="linkUrl" type="text" inputMode="url"
                placeholder="https://contoh.com" autoComplete="off"
                value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
              <p className="hint">wajib diawali http:// atau https:// — contoh: https://joyoboyofarm.my.id</p>
            </div>
            <div className="field">
              <label htmlFor="linkLabel">nama qr <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(opsional)</span></label>
              <input className="input" id="linkLabel" type="text" placeholder="misal: link toko"
                maxLength={60} autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>
          </>
        )}

        {jenis === 'teks' && (
          <>
            <div className="field">
              <label htmlFor="teksIsi">isi teks</label>
              <textarea className={inputKelas('teksIsi')} id="teksIsi" placeholder="tulis teks apa pun di sini…"
                maxLength={1200} value={teksIsi} onChange={(e) => setTeksIsi(e.target.value)} />
              <p className="hint"><span>{teksIsi.length}</span>/1200 karakter. makin panjang teksnya, makin padat qr-nya.</p>
            </div>
            <div className="field">
              <label htmlFor="teksLabel">nama qr <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(opsional)</span></label>
              <input className="input" id="teksLabel" type="text" placeholder="misal: catatan penting"
                maxLength={60} autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>
          </>
        )}

        {jenis === 'wifi' && (
          <>
            <div className="field">
              <label htmlFor="wifiSsid">nama wifi (ssid)</label>
              <input className={inputKelas('wifiSsid')} id="wifiSsid" type="text" placeholder="misal: RumahKyoo_5G"
                autoComplete="off" value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} />
            </div>
            <div className="two-col">
              <div className="field">
                <label htmlFor="wifiPass">kata sandi</label>
                <input className={inputKelas('wifiPass')} id="wifiPass" type="text" placeholder="sandi wifi"
                  autoComplete="off" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="wifiEnc">keamanan</label>
                <select className="input" id="wifiEnc" value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value)}>
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">tanpa sandi</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="wifiLabel">nama qr <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(opsional)</span></label>
              <input className="input" id="wifiLabel" type="text" placeholder="misal: wifi rumah"
                maxLength={60} autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>
            <p className="hint" style={{ marginTop: -8, marginBottom: 16 }}>pas di-scan, hp langsung nyambung ke wifi ini tanpa ketik sandi.</p>
          </>
        )}

        {jenis === 'email' && (
          <>
            <div className="field">
              <label htmlFor="emailTo">alamat email tujuan</label>
              <input className={inputKelas('emailTo')} id="emailTo" type="text" inputMode="email"
                placeholder="nama@email.com" autoComplete="off"
                value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="emailLabel">nama qr <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>(opsional)</span></label>
              <input className="input" id="emailLabel" type="text" placeholder="misal: email kontak"
                maxLength={60} autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>
          </>
        )}

        <div className="two-col">
          <div className="field">
            <label>warna qr</label>
            <div className="swatches" role="group" aria-label="warna qr">
              {WARNA_QR.map((c) => (
                <button key={c} type="button" className="swatch" style={{ background: c }}
                  aria-pressed={warna === c} aria-label={c} onClick={() => setWarna(c)} />
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="qrSize">ukuran unduhan</label>
            <select className="input" id="qrSize" value={ukuranUnduhan}
              onChange={(e) => onUkuranUnduhan(Number(e.target.value))}>
              <option value={256}>kecil — 256 px</option>
              <option value={512}>sedang — 512 px</option>
              <option value={1024}>besar — 1024 px</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-block" disabled={lagiKirim}>
          <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 21v.01M14 21v.01M18 18h3v3" /></svg>
          {lagiKirim ? 'lagi dibuat...' : 'generate qr'}
        </button>
      </form>
    </section>
  )
}
