export type PetugasRole = "admin" | "petugas_bsu" | "petugas_bsi";

export const ROLE_LABELS: Record<PetugasRole, string> = {
  admin: "Admin",
  petugas_bsu: "Petugas BSU",
  petugas_bsi: "Petugas BSI",
};

export type BankSampahTipe = "bsu" | "bsi";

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

export interface JenisSampah {
  id: string;
  nama_sampah: string;
  deskripsi: string | null;
  satuan: string;
  // Only the BSI price lives on jenis_sampah; per-BSU and per-pengepul
  // prices live in their own tables.
  harga_bsi: string | number;
  created_at: string;
}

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

export type CreateJenisSampahPayload = {
  nama_sampah: string;
  deskripsi?: string;
  satuan?: string;
  harga_bsi: number;
};

// The update schema accepts null to clear deskripsi, unlike create.
export type UpdateJenisSampahPayload = Partial<
  Omit<CreateJenisSampahPayload, "deskripsi">
> & {
  deskripsi?: string | null;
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

export function formatRupiah(amount: number | null | undefined): string {
  const value = Number(amount);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}
