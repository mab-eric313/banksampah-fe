import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiSafe } from "@/lib/api/axios";
import { AUTH_DELETE_ACCOUNT, ROLE_LABELS, TIPE_LABELS } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Trash2, User, Key } from "lucide-react";
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function TabbedUserProfile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading } = useAuth();

  const [showDeleteAlert, setShowDeleteAlert] = React.useState(false);
  const [deletingAccount, setDeletingAccount] = React.useState(false);

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    const res = await apiSafe.delete<{ result: { message: string } }>(
      AUTH_DELETE_ACCOUNT,
    );
    setDeletingAccount(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Akun berhasil dihapus");
    queryClient.setQueryData(["auth_user"], null);
    queryClient.clear();
    navigate("/login");
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-6 md:px-6 2xl:max-w-[1400px]">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex items-center gap-6">
            <Skeleton className="size-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-6 md:px-6 2xl:max-w-[1400px]">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
            <p className="text-sm text-muted-foreground">
              Gagal memuat data akun.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const initials = (user?.nama_lengkap ?? user?.username ?? "U")
    .split(" ")
    .map((word) => word.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Trash2 className="size-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>Konfirmasi Hapus Akun</AlertDialogTitle>
            <AlertDialogDescription>
              Akun ini akan dihapus permanen. Seluruh data terkait akan hilang
              dan tidak bisa dikembalikan. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deletingAccount}
            >
              {deletingAccount ? "Menghapus..." : "Ya, Hapus Akun"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="container mx-auto px-4 py-6 md:px-6 2xl:max-w-[1400px]">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 flex items-center gap-6">
            <Avatar className="size-20">
              <AvatarImage
                src="https://api.dicebear.com/10.x/notionists/svg?seed=Felix"
                alt="User"
              />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-semibold">Account Settings</h1>
              <p className="text-muted-foreground text-sm">
                Kelola pengaturan akun dan keamanan
              </p>
            </div>
          </div>

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="h-auto w-full justify-start gap-6 bg-transparent p-0">
              <TabsTrigger
                value="profile"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                <User className="mr-2 size-4" />
                Profile
              </TabsTrigger>
              <TabsTrigger
                value="security"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                <Key className="mr-2 size-4" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
              <Card className="p-0">
                <CardContent className="p-6">
                  <h2 className="mb-4 text-lg font-semibold">
                    Profile Details
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nama">Nama Lengkap</Label>
                      <Input
                        id="nama"
                        value={user?.nama_lengkap ?? ""}
                        readOnly
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={user?.username ?? ""}
                        readOnly
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <div className="flex h-8 items-center">
                        <Badge variant="outline" className="px-2 py-1">
                          {user ? ROLE_LABELS[user.role] : ""}
                        </Badge>
                        {user?.isSuperUser && (
                          <Badge variant="secondary" className="ml-2 px-2 py-1">
                            <ShieldCheck className="mr-1 size-3" />
                            Superuser
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unit">Bank Sampah</Label>
                      <Input
                        id="unit"
                        value={
                          user?.bank_sampah
                            ? `${user.bank_sampah.nama} (${TIPE_LABELS[user.bank_sampah.tipe]})`
                            : "Belum terhubung ke unit"
                        }
                        readOnly
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card className="p-0 border-destructive/50">
                <CardContent className="p-6">
                  <h2 className="mb-1 text-lg font-semibold text-destructive">
                    Hapus Akun
                  </h2>
                  <p className="text-muted-foreground text-sm mb-4">
                    Menghapus akun akan menghilangkan seluruh data secara
                    permanen. Tindakan ini tidak dapat dibatalkan. Superuser
                    tidak bisa menghapus akunnya sendiri.
                  </p>
                  <Button
                    variant="destructive"
                    onClick={() => setShowDeleteAlert(true)}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Hapus Akun
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}
