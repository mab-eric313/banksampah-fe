import { apiSafe } from "@/lib/api/axios";
import {
  AUTH_ME,
  LOGIN,
  LOGOUT,
  type Petugas,
  type SignOutResponse,
  type User,
  type UserResponse,
} from "@/lib/types";
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "./auth-context";

function toUser(petugas: Petugas): User {
  return {
    id: petugas.id,
    username: petugas.username,
    nama_lengkap: petugas.nama_lengkap,
    role: petugas.role,
    isSuperUser: petugas.isSuperUser ?? false,
    id_bank_sampah: petugas.id_bank_sampah,
    bank_sampah: petugas.bank_sampah ?? null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user, isLoading: loading } = useQuery({
    queryKey: ["auth_user"],
    queryFn: async () => {
      const response = await apiSafe.get<UserResponse>(AUTH_ME);
      return response.data?.result ? toUser(response.data.result) : null;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const signIn = React.useCallback(
    async (
      username: string,
      password: string,
    ): Promise<{ error: string | null }> => {
      const response = await apiSafe.post<UserResponse>(LOGIN, {
        username,
        password,
      });
      if (response.error) {
        return {
          error: response.error.includes("401")
            ? "Username atau password salah. Silakan coba lagi."
            : response.error,
        };
      }
      if (!response.data?.result) {
        return { error: "Tidak ada data dari server" };
      }
      queryClient.setQueryData(["auth_user"], toUser(response.data.result));
      return { error: null };
    },
    [queryClient],
  );

  const signOut = React.useCallback(async (): Promise<{
    error: string | null;
  }> => {
    const response = await apiSafe.post<SignOutResponse>(LOGOUT, {});

    if (response.error) {
      return { error: response.error };
    }

    queryClient.setQueryData(["auth_user"], null);
    // Clear every cached query so the previous user's data never leaks.
    queryClient.clear();
    return { error: null };
  }, [queryClient]);

  const value = React.useMemo(
    () => ({ user: user ?? null, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
