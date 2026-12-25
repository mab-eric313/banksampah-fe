import { apiSafe } from "@/lib/api/axios";
import {
  JENIS_SAMPAH,
  PENIMBANGAN,
  WARGA,
  type CatatPenimbanganPayload,
  type CatatPenimbanganResponse,
  type CatatPenimbanganResult,
  type HargaSampahBSU,
  type MasterList,
  type Warga,
} from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const PRICE_LIMIT = 100;

// The BSU price endpoint already returns only jenis with a price for that bank.
export function useHargaBsuOptions(idBankSampah?: string) {
  const query = useQuery({
    queryKey: ["jenis-sampah", "harga", "bsu-options", idBankSampah ?? ""],
    enabled: !!idBankSampah,
    queryFn: async (): Promise<HargaSampahBSU[]> => {
      const params = new URLSearchParams({
        page: "1",
        limit: String(PRICE_LIMIT),
        id_bank_sampah: idBankSampah as string,
      });
      const response = await apiSafe.get<MasterList<HargaSampahBSU>>(
        `${JENIS_SAMPAH}/bsu?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return response.data?.data ?? [];
    },
    staleTime: 60 * 1000,
  });

  return {
    prices: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useWargaOptions({
  idBankSampah,
  search,
}: {
  idBankSampah?: string;
  search?: string;
}) {
  const term = search?.trim() ?? "";
  const query = useQuery({
    queryKey: ["warga", "options", idBankSampah ?? "", term],
    enabled: !!idBankSampah,
    queryFn: async (): Promise<Warga[]> => {
      const params = new URLSearchParams({
        page: "1",
        limit: String(PRICE_LIMIT),
        id_bank_sampah: idBankSampah as string,
      });
      if (term) params.set("search", term);
      const response = await apiSafe.get<MasterList<Warga>>(`${WARGA}?${params}`);
      if (response.error) throw new Error(response.error);
      return response.data?.data ?? [];
    },
    staleTime: 60 * 1000,
  });

  return {
    options: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useCatatPenimbangan() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (
      payload: CatatPenimbanganPayload,
    ): Promise<CatatPenimbanganResult> => {
      const res = await apiSafe.post<CatatPenimbanganResponse>(
        PENIMBANGAN,
        payload,
      );
      if (res.error) throw new Error(res.error);
      if (!res.data?.result) throw new Error("Data penimbangan tidak diterima");
      return res.data.result;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Penimbangan berhasil disimpan.");
      // The transaction updates bank cash, so keep cached master data fresh.
      queryClient.invalidateQueries({ queryKey: ["bank-sampah"] });
      queryClient.invalidateQueries({ queryKey: ["warga"] });
    },
  });

  return mutation;
}
