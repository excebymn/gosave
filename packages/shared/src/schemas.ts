import { z } from 'zod'
import { copy } from './brand'
import { GoSaveError } from './errors'

const NOMINAL_MAKS = 2_147_483_647 // batas integer Postgres

const tanggal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid.')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
  }, 'Tanggal tidak valid.')

export const nasabahInputSchema = z.object({
  id: z.string().uuid().optional(),
  no_rekening: z
    .string()
    .trim()
    .max(20, 'No. rekening maksimal 20 karakter.')
    .optional()
    .transform((v) => (v ? v : undefined)), // kosong = dibuat otomatis
  nama_siswa: z.string().trim().min(1, 'Nama siswa wajib diisi.').max(100, 'Nama siswa maksimal 100 karakter.'),
  kelas: z.string().trim().min(1, 'Kelas wajib diisi.').max(20, 'Kelas maksimal 20 karakter.'),
  status: z.enum(['aktif', 'nonaktif']).optional(),
})

export const transaksiInputSchema = z.object({
  id_nasabah: z.string().uuid('Pilih nasabah dulu.'),
  jenis_transaksi: z.enum(['Setor', 'Tarik']),
  nominal: z
    .number()
    .int('Nominal harus bilangan bulat.')
    .positive(copy.nominalInvalid)
    .max(NOMINAL_MAKS, 'Nominal terlalu besar.'),
  tanggal,
  petugas: z.string().trim().min(1, 'Nama petugas wajib diisi.').max(100, 'Nama petugas maksimal 100 karakter.'),
  id_petugas: z.string().uuid().nullish(),
  keterangan: z.string().trim().max(500, 'Keterangan maksimal 500 karakter.').nullish(),
})

export const pengumumanInputSchema = z.object({
  id: z.string().uuid().optional(),
  judul: z.string().trim().min(1, 'Judul wajib diisi.').max(120, 'Judul maksimal 120 karakter.'),
  isi: z.string().trim().min(1, 'Isi wajib diisi.').max(500, 'Isi maksimal 500 karakter.'),
  tampil_sampai: tanggal.nullish(),
  aktif: z.boolean().optional(),
})

export const targetInputSchema = z.object({
  id: z.string().uuid().optional(),
  id_nasabah: z.string().uuid().nullish(),
  nama: z.string().trim().min(1, 'Nama target wajib diisi.').max(100, 'Nama target maksimal 100 karakter.'),
  nominal: z.number().int('Nominal harus bilangan bulat.').positive(copy.nominalInvalid).max(9_000_000_000_000, 'Nominal terlalu besar.'),
  tenggat: tanggal.nullish(),
})

/** Validasi dengan pesan Indonesia. Galat pertama dijadikan GoSaveError('validasi'). */
export function parseOrThrow<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const hasil = schema.safeParse(data)
  if (hasil.success) return hasil.data
  throw new GoSaveError('validasi', hasil.error.issues[0]?.message ?? 'Data tidak valid.', hasil.error.issues)
}

// ---- Cadangan (ekspor/impor Mode Demo)

const waktu = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Waktu tidak valid.')

export const nasabahRecordSchema = z.object({
  id: z.string().uuid(),
  no_rekening: z.string().min(1).max(20),
  nama_siswa: z.string().min(1).max(100),
  kelas: z.string().min(1).max(20),
  status: z.enum(['aktif', 'nonaktif']),
  created_at: waktu,
  updated_at: waktu,
})

export const transaksiRecordSchema = z.object({
  id: z.string().uuid(),
  id_nasabah: z.string().uuid(),
  jenis_transaksi: z.enum(['Setor', 'Tarik']),
  nominal: z.number().int().positive().max(NOMINAL_MAKS),
  tanggal,
  petugas: z.string().min(1).max(100),
  id_petugas: z.string().nullable(),
  keterangan: z.string().max(500).nullable(),
  created_at: waktu,
})

export const cadanganSchema = z.object({
  aplikasi: z.literal('GoSave'),
  versi: z.literal(1),
  diekspor: z.string(),
  nasabah: z.array(nasabahRecordSchema),
  transaksi_tabungan: z.array(transaksiRecordSchema),
})

export type Cadangan = z.output<typeof cadanganSchema>
