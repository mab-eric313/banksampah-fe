import { apiSafe } from "@/lib/api/axios";
import {
  BANK_SAMPAH,
  type BankSampah,
  type BankSampahPayload,
  type BankSampahTipe,
  type MasterList,
} from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const EMPTY: MasterList<BankSampah> = {
  data: [],
  meta: { page: 1, limit: 10, total: 0, total_page: 0 },
};

export function useBankSampah({
  page,
  pageSize,
  search,
  tipe,
}: {
  page: number;
  pageSize: number;
  search?: string;
  tipe?: BankSampahTipe;
}) {
  const queryClient = useQueryClient();
  const term = search?.trim() ?? "";

  const query = useQuery({
    queryKey: ["bank-sampah", page, pageSize, term, tipe ?? "all"],
    queryFn: async (): Promise<MasterList<BankSampah>> => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (term) params.set("search", term);
      if (tipe) params.set("tipe", tipe);
      const response = await apiSafe.get<MasterList<BankSampah>>(
        `${BANK_SAMPAH}?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return response.data ?? EMPTY;
    },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["bank-sampah"] });

  const create = useMutation({
    mutationFn: async (payload: BankSampahPayload) => {
      const res = await apiSafe.post<{ data: BankSampah }>(
        BANK_SAMPAH,
        payload,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Bank sampah berhasil ditambahkan.");
      invalidate();
    },
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<BankSampahPayload>;
    }) => {
      const res = await apiSafe.patch<{ data: BankSampah }>(
        `${BANK_SAMPAH}/${id}`,
        payload,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Bank sampah berhasil diperbarui.");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiSafe.post<{ data: { message: string } }>(
        `${BANK_SAMPAH}/delete`,
        { id },
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Bank sampah berhasil dihapus.");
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
    create,
    update,
    remove,
  };
}

// Selects only ever need id, nama and tipe, so it fetches one wide page.
export function useBankSampahOptions() {
  const query = useQuery({
    queryKey: ["bank-sampah", "options"],
    queryFn: async () => {
      const response = await apiSafe.get<MasterList<BankSampah>>(
        `${BANK_SAMPAH}?page=1&limit=100`,
      );
      if (response.error) throw new Error(response.error);
      return (response.data?.data ?? []).map((item) => ({
        id: item.id,
        nama: item.nama,
        tipe: item.tipe,
      }));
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
