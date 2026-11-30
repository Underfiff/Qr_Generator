// Lapisan API: semua panggilan ke backend FastAPI lewat sini.
// Alamat backend dibaca dari VITE_API_URL, default http://localhost:8000.
export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:8000'

export type JenisQr = 'link' | 'teks' | 'wifi' | 'email'

export interface EntriQr {
  id: number
  nama: string
  jenis: JenisQr
  data: string
  konten_qr: string
  deskripsi: string
  ukuran: number
  warna: string
  warna_latar: string
  valid: boolean
  alasan_validasi: string
  ukuran_bytes: number
  dibuat_pada: string
  gambar_base64: string
}

export interface JenisInfo {
  kode: string
  contoh: string
  deskripsi: string
  konten_qr_contoh: string
}

export interface ValidasiHasil {
  id?: number
  jenis: string
  data: string
  konten_qr: string
  valid: boolean
  alasan: string
}

export interface ApiError {
  status: number | null
  pesan: string
}

// Ambil pesan "detail" dari jawaban error FastAPI (400/404/422),
// atau tandai jelas kalau backend tidak terjangkau sama sekali.
async function bacaError(res: Response): Promise<ApiError> {
  let pesan = `HTTP ${res.status}`
  try {
    const body = await res.json()
    if (typeof body?.detail === 'string') pesan = body.detail
    else if (Array.isArray(body?.detail)) {
      pesan = body.detail.map((d: { msg?: string }) => d.msg || 'Input tidak valid').join('; ')
    }
  } catch {
    // biarkan pesan default HTTP status
  }
  return { status: res.status, pesan }
}

async function panggil<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    })
  } catch {
    throw { status: null, pesan: 'Backend tidak terjangkau. Pastikan FastAPI jalan di ' + API_URL + ' (uvicorn app.main:app --reload).' } as ApiError
  }
  if (!res.ok) throw await bacaError(res)
  return res.json() as Promise<T>
}

export const api = {
  cekBackend: () => panggil<{ status: string }>('/'),
  daftarJenis: () => panggil<JenisInfo[]>('/jenis'),
  daftarQr: (jenis?: string) =>
    panggil<EntriQr[]>(jenis ? `/qr?jenis=${encodeURIComponent(jenis)}` : '/qr'),
  detailQr: (id: number) => panggil<EntriQr>(`/qr/${id}`),
  buatQr: (body: Record<string, unknown>) =>
    panggil<EntriQr>('/qr', { method: 'POST', body: JSON.stringify(body) }),
  validasiQr: (id: number) => panggil<ValidasiHasil>(`/qr/${id}/validasi`),
  hapusQr: (id: number) => panggil<{ detail: string }>(`/qr/${id}`, { method: 'DELETE' }),
  urlGambar: (id: number) => `${API_URL}/qr/${id}/gambar`,
}
