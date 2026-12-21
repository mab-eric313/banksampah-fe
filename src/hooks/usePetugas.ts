import { apiSafe } from "@/lib/api/axios";
import {
  REGISTER,
  type Petugas,
  type RegisterPetugasPayload,
} from "@/lib/types";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

export function usePetugas() {
  const create = useMutation({
    mutationFn: async (payload: RegisterPetugasPayload) => {
      const res = await apiSafe.post<{ result: Petugas }>(REGISTER, payload);
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => {
      toast.error(
        err.message.includes("sudah ada")
          ? "Username sudah terdaftar."
          : err.message,
      );
    },
    onSuccess: () => toast.success("Petugas berhasil ditambahkan."),
  });

  return { create };
}
