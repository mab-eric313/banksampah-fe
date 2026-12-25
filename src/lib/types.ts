export type PetugasRole = "admin" | "petugas_bsu" | "petugas_bsi";

export const ROLE_LABELS: Record<PetugasRole, string> = {
  admin: "Admin",
  petugas_bsu: "Petugas BSU",
  petugas_bsi: "Petugas BSI",
};

export type BankSampahTipe = "bsu" | "bsi";

export type Status = "aktif" | "nonaktif";
export const STATUS_LABELS: Record<Status, string> = {
  aktif: "Aktif",
  nonaktif: "Non Aktif",
};

export type HargaLevel = "nasabah" | "bsu" | "pengepul";
export const LEVEL_LABELS: Record<HargaLevel, string> = {
  nasabah: "Nasabah",
  bsu: "BSU",
  pengepul: "Pengepul",
}

export type StatusBayar = "belum" | "lunas";
export const BAYAR_LABELS: Record<StatusBayar, string> = {
  belum: "Belum",
  lunas: "Lunas",
};

export type JenisTransaksi = 
  "setor_sampah" | "tarik_tunai" | "pembayaran_induk" | 
  "penjualan_pengepul" | "penyesuaian";
export const TRANSAKSI_LABELS: Record<JenisTransaksi, string> = {
  setor_sampah: "Setor Sampah",
  tarik_tunai: "Tarik Tunai",
  pembayaran_induk: "Pembayaran Induk",
  penjualan_pengepul: "Penjualan Pengepul",
  penyesuaian: "Penyesuaian",
}

export const TIPE_LABELS: Record<BankSampahTipe, string> = {
  bsu: "BSU (Unit)",
  bsi: "BSI (Induk)",
};

export const URL = import.meta.env.VITE_URL;
export const AUTH_ME = `${URL}/auth/me`;
export const LOGIN = `${URL}/auth/login`;
export const REGISTER = `${URL}/auth`;
export const LOGOUT = `${URL}/auth/logout`;
export const REFRESH = `${URL}/token`;
export const AUTH_DELETE_ACCOUNT = `${URL}/auth/delete`;

export const JENIS_SAMPAH = `${URL}/master/jenis-sampah`;
export const BANK_SAMPAH = `${URL}/master/bank-sampah`;
export const PENGEPUL = `${URL}/master/pengepul`;
export const WARGA = `${URL}/master/warga`;
export const PENIMBANGAN = `${URL}/penimbangan`;

export type SignOutResponse = {
  result: {
    message: string;
  };
};

export type Petugas = {
  id: string;
  username: string;
  nama_lengkap: string;
  role: PetugasRole;
  isSuperUser?: boolean | null;
  status?: "aktif" | "nonaktif";
  id_bank_sampah: string | null;
  bank_sampah?: {
    id: string;
    nama: string;
    tipe: BankSampahTipe;
  } | null;
};

export type UserResponse = {
  result: Petugas;
};

export type User = Petugas;

export type HargaTipe = "bsi" | "bsu" | "pengepul";

// Master jenis_sampah: no price fields, prices live in their own tables.
export interface JenisSampah {
  id: string;
  nama_sampah: string;
  deskripsi: string | null;
  satuan: string;
  created_at: string;
}

// Per-bank price rows: they carry their owner's price instead of the global
// one. harga_*_id is the price row's own PK, which the PATCH/delete routes take.
export interface HargaSampahBSI {
  id: string;
  nama_sampah: string;
  deskripsi: string | null;
  satuan: string;
  harga_bsi_id: string | null;
  bank_sampah_id: string | null;
  bank_sampah_nama: string | null;
  harga_bsi: string | number | null;
  created_at: string;
}

export interface HargaSampahBSU {
  harga_bsu_id: string;
  jenis_sampah_id: string;
  nama_sampah: string;
  satuan: string;
  deskripsi: string | null;
  status: "aktif" | "nonaktif";
  harga_nasabah: string | number;
  bank_sampah_id: string;
  bank_sampah_nama: string;
}

export interface HargaSampahPengepul {
  harga_pengepul_id: string;
  nama_sampah: string;
  satuan: string;
  deskripsi: string | null;
  status: "aktif" | "nonaktif";
  harga_pengepul: string | number;
  pengepul_nama: string;
}

export type HargaSampahRow =
  | HargaSampahBSI
  | HargaSampahBSU
  | HargaSampahPengepul;

export interface BankSampah {
  id: string;
  nama: string;
  tipe: BankSampahTipe;
  alamat: string | null;
  kontak: string | null;
  status: "aktif" | "nonaktif";
  saldo_kas: string | number;
  created_at: string;
}

export interface Pengepul {
  id: string;
  nama: string;
  kontak: string | null;
  alamat: string | null;
  status: "aktif" | "nonaktif";
  created_at: string;
}

export interface Warga {
  id: string;
  nama_lengkap: string | null;
  alamat: string | null;
  kontak: string | null;
  status: "aktif" | "nonaktif";
  id_bank_sampah: string;
  saldo: string | number;
  created_at: string;
  bank_sampah?: {
    nama: string;
    alamat: string | null;
    kontak: string | null;
    tipe: BankSampahTipe;
  } | null;
}

export interface MasterMeta {
  page: number;
  limit: number;
  total: number;
  total_page: number;
}

export interface MasterList<T> {
  data: T[];
  meta: MasterMeta;
}

// Jenis sampah is global master data; every price lives in its own table.
export type CreateJenisSampahPayload = {
  nama_sampah: string;
  deskripsi?: string;
  satuan?: string;
};

// The update schema accepts null to clear deskripsi, unlike create.
export type UpdateJenisSampahPayload = Partial<
  Omit<CreateJenisSampahPayload, "deskripsi">
> & {
  deskripsi?: string | null;
};

// Prices are owned by a bank/pengepul; each level has its own create shape.
export type CreateHargaBSIPayload = {
  id_bank_sampah: string;
  id_jenis_sampah: string;
  harga_bsi: number;
};

export type CreateHargaBSUPayload = {
  id_bank_sampah: string;
  id_jenis_sampah: string;
  harga_nasabah: number;
};

export type CreateHargaPengepulPayload = {
  id_pengepul: string;
  id_jenis_sampah: string;
  harga_pengepul: number;
};

export type BankSampahPayload = {
  nama: string;
  tipe: BankSampahTipe;
  alamat?: string;
  kontak?: string;
};

export type PengepulPayload = {
  nama: string;
  alamat?: string;
  kontak?: string;
};

export type WargaPayload = {
  nama_lengkap: string;
  alamat?: string;
  kontak?: string;
  id_bank_sampah: string;
};

// The update schema accepts null to clear a field, unlike create.
export type WargaUpdatePayload = Partial<
  Omit<WargaPayload, "alamat" | "kontak">
> & {
  alamat?: string | null;
  kontak?: string | null;
};

export type RegisterPetugasPayload = {
  username: string;
  password: string;
  nama_lengkap: string;
  role: PetugasRole;
  isSuperUser?: boolean;
};

export type CatatPenimbanganItem = {
  id_jenis_sampah: string;
  kg: number;
};

export type CatatPenimbanganPayload = {
  id_warga: string;
  id_bank_sampah: string;
  items: CatatPenimbanganItem[];
};

export interface CatatPenimbanganResult {
  penimbangan: {
    id: string;
    tanggal: string;
    total_harga: string | number;
    transaksiId: string | null;
  };
  detail: { count: number };
  transaksi: {
    id: string;
    tanggal: string;
    nilai: string | number;
  };
  bank_sampah: BankSampah;
}

export type CatatPenimbanganResponse = {
  result: CatatPenimbanganResult;
};

export function formatRupiah(amount: number | null | undefined): string {
  const value = Number(amount);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}
