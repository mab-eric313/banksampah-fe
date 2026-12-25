import { apiSafe } from "@/lib/api/axios";
import {
  JENIS_SAMPAH,
  type CreateJenisSampahPayload,
  type JenisSampah,
  type MasterList,
  type UpdateJenisSampahPayload,
} from "@/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const EMPTY: MasterList<JenisSampah> = {
  data: [],
  meta: { page: 1, limit: 10, total: 0, total_page: 0 },
};

export function useJenisSampah({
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
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["jenis-sampah"] });

  const query = useQuery({
    queryKey: ["jenis-sampah", "master", page, pageSize, term],
    queryFn: async (): Promise<MasterList<JenisSampah>> => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (term) params.set("search", term);
      const response = await apiSafe.get<MasterList<JenisSampah>>(
        `${JENIS_SAMPAH}?${params}`,
      );
      if (response.error) throw new Error(response.error);
      return response.data ?? EMPTY;
    },
  });

  const create = useMutation({
    mutationFn: async (payload: CreateJenisSampahPayload) => {
      const res = await apiSafe.post<{ data: JenisSampah }>(
        JENIS_SAMPAH,
        payload,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Jenis sampah berhasil ditambahkan.");
      invalidate();
    },
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateJenisSampahPayload;
    }) => {
      const res = await apiSafe.patch<{ data: JenisSampah }>(
        `${JENIS_SAMPAH}/${id}`,
        payload,
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Jenis sampah berhasil diperbarui.");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiSafe.post<{ data: { message: string } }>(
        `${JENIS_SAMPAH}/delete`,
        { id },
      );
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    onError: (err) => toast.error(err.message),
    onSuccess: () => {
      toast.success("Jenis sampah berhasil dihapus.");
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

// The price form needs jenis_sampah ids; this uses the same master list.
export function useJenisSampahOptions() {
  const query = useQuery({
    queryKey: ["jenis-sampah", "options"],
    queryFn: async () => {
      const response = await apiSafe.get<MasterList<JenisSampah>>(
        `${JENIS_SAMPAH}?page=1&limit=100`,
      );
      if (response.error) throw new Error(response.error);
      return (response.data?.data ?? []).map(
        ({ id, nama_sampah, satuan }) => ({ id, nama_sampah, satuan }),
      );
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
