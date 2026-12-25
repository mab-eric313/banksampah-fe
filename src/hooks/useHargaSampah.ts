import { apiSafe } from "@/lib/api/axios";
import {
  JENIS_SAMPAH,
  type CreateHargaBSIPayload,
  type CreateHargaBSUPayload,
  type CreateHargaPengepulPayload,
  type HargaSampahRow,
  type HargaTipe,
  type MasterList,
} from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const EMPTY: MasterList<HargaSampahRow> = {
  data: [],
  meta: { page: 1, limit: 10, total: 0, total_page: 0 },
};

const ENDPOINT: Record<HargaTipe, string> = {
  bsi: "bsi",
  bsu: "bsu",
  pengepul: "pengepul",
};

export function useHargaSampah({
  page,
  pageSize,
  search,
  tipe,
  idRef,
}: {
  page: number;
  pageSize: number;
  search?: string;
  tipe?: HargaTipe;
  idRef?: string;
}) {
  const queryClient = useQueryClient();
  const term = search?.trim() ?? "";

  const query = useQuery({
    queryKey: [
      "jenis-sampah",
      "harga",
      page,
      pageSize,
      term,
      tipe ?? "all",
      idRef ?? "",
    ],
    // Per-bank lists require their owner id, so nothing is fetched before
    // the user picks a bank.
    enabled: !!tipe && !!idRef,
    queryFn: async (): Promise<MasterList<HargaSampahRow>> => {
      const level = tipe as HargaTipe;
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (term) params.set("search", term);
      // BSI filters its price per bank; pengepul is a separate entity.
      if (level === "bsi" || level === "bsu") {
        params.set("id_bank_sampah", idRef as string);
      }
      if (level === "pengepul") params.set("id_pengepul", idRef as string);
      const response = await apiSafe.get<MasterList<HargaSampahRow>>(
        `${JENIS_SAMPAH}/${ENDPOINT[level]}?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return response.data ?? EMPTY;
    },
  });

  // Master jenis mutations share this prefix to keep options and prices fresh.
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["jenis-sampah"] });

  // All three levels share the same price lifecycle; only the body key and
  // owner id param differ, keyed off the level.
  const createHarga = useMutation({
    mutationFn: async ({
      tipe,
      idRef,
      idJenis,
      harga,
    }: {
      tipe: HargaTipe;
      idRef: string;
      idJenis: string;
      harga: number;
    }) => {
      const body:
        | CreateHargaBSIPayload
        | CreateHargaBSUPayload
        | CreateHargaPengepulPayload =
        tipe === "bsi"
          ? { id_bank_sampah: idRef, id_jenis_sampah: idJenis, harga_bsi: harga }
          : tipe === "bsu"
            ? {
                id_bank_sampah: idRef,
                id_jenis_sampah: idJenis,
                harga_nasabah: harga,
              }
            : { id_pengepul: idRef, id_jenis_sampah: idJenis, harga_pengepul: harga };
      const res = await apiSafe.post<{ data: unknown }>(
        `${JENIS_SAMPAH}/${ENDPOINT[tipe]}`,
        body,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Harga berhasil ditambahkan.");
      invalidate();
    },
  });

  // Price rows are addressed by their own PK, never by jenis/bank ids.
  const updateHarga = useMutation({
    mutationFn: async ({
      tipe,
      id,
      harga,
    }: {
      tipe: HargaTipe;
      id: string;
      harga: number;
    }) => {
      const body =
        tipe === "bsi"
          ? { harga_bsi: harga }
          : tipe === "bsu"
            ? { harga_nasabah: harga }
            : { harga_pengepul: harga };
      const res = await apiSafe.patch<{ data: unknown }>(
        `${JENIS_SAMPAH}/${ENDPOINT[tipe]}/${id}`,
        body,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Harga berhasil diperbarui.");
      invalidate();
    },
  });

  const removeHarga = useMutation({
    mutationFn: async ({ tipe, id }: { tipe: HargaTipe; id: string }) => {
      const res = await apiSafe.post<{ data: { message: string } }>(
        `${JENIS_SAMPAH}/${ENDPOINT[tipe]}/delete`,
        { id },
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Harga berhasil dihapus.");
      invalidate();
    },
  });

  const meta = query.data?.meta;

  return {
    records: query.data?.data ?? [],
    meta,
    total: meta?.total ?? 0,
    totalPages: meta?.total_page ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
    createHarga,
    updateHarga,
    removeHarga,
  };
}

// Full list of already-priced jenis for one owner, so the create dialog can
// exclude duplicates across every page instead of only the visible rows.
export function usePricedJenisOptions({
  tipe,
  idRef,
}: {
  tipe?: HargaTipe;
  idRef?: string;
}) {
  const query = useQuery({
    queryKey: ["jenis-sampah", "priced", tipe ?? "", idRef ?? ""],
    enabled: !!tipe && !!idRef,
    queryFn: async (): Promise<string[]> => {
      const level = tipe as HargaTipe;
      const params = new URLSearchParams({ page: "1", limit: "100" });
      if (level === "pengepul") params.set("id_pengepul", idRef as string);
      else params.set("id_bank_sampah", idRef as string);
      const response = await apiSafe.get<MasterList<HargaSampahRow>>(
        `${JENIS_SAMPAH}/${ENDPOINT[level]}?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return (response.data?.data ?? []).map((item) => item.nama_sampah);
    },
    staleTime: 60 * 1000,
  });

  return {
    pricedNames: new Set(query.data ?? []),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
