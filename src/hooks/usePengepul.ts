import { apiSafe } from "@/lib/api/axios";
import {
  PENGEPUL,
  type MasterList,
  type Pengepul,
  type PengepulPayload,
} from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const EMPTY: MasterList<Pengepul> = {
  data: [],
  meta: { page: 1, limit: 10, total: 0, total_page: 0 },
};

export function usePengepul({
  page,
  pageSize,
  search,
}: {
  page: number;
  pageSize: number;
  search?: string;
}) {
  const queryClient = useQueryClient();
  const term = search?.trim() ?? "";

  const query = useQuery({
    queryKey: ["pengepul", page, pageSize, term],
    queryFn: async (): Promise<MasterList<Pengepul>> => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (term) params.set("search", term);
      const response = await apiSafe.get<MasterList<Pengepul>>(
        `${PENGEPUL}?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return response.data ?? EMPTY;
    },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["pengepul"] });

  const create = useMutation({
    mutationFn: async (payload: PengepulPayload) => {
      const res = await apiSafe.post<{ data: Pengepul }>(PENGEPUL, payload);
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Pengepul berhasil ditambahkan.");
      invalidate();
    },
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<PengepulPayload>;
    }) => {
      const res = await apiSafe.patch<{ data: Pengepul }>(
        `${PENGEPUL}/${id}`,
        payload,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Pengepul berhasil diperbarui.");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiSafe.post<{ data: { message: string } }>(
        `${PENGEPUL}/delete`,
        { id },
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Pengepul berhasil dihapus.");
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

// Pengepul is not a bank_sampah, so its price selector needs its own options.
export function usePengepulOptions() {
  const query = useQuery({
    queryKey: ["pengepul", "options"],
    queryFn: async () => {
      const response = await apiSafe.get<MasterList<Pengepul>>(
        `${PENGEPUL}?page=1&limit=100`,
      );
      if (response.error) throw new Error(response.error);
      return (response.data?.data ?? []).map((item) => ({
        id: item.id,
        nama: item.nama,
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
