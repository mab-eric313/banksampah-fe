import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { usePetugas } from "@/hooks/usePetugas";
import { ROLE_LABELS, type PetugasRole } from "@/lib/types";
import { UserPlus } from "lucide-react";
import * as React from "react";

const EMPTY_FORM = {
  username: "",
  nama: "",
  password: "",
  role: "petugas_bsu" as PetugasRole,
  isSuperUser: false,
};

export function PetugasPage() {
  const { user } = useAuth();
  const { create } = usePetugas();

  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");

  // Only a superuser may grant the superuser flag.
  const canGrantSuperUser = user?.isSuperUser === true;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (form.username.trim().length < 4) {
      setFormError("Username minimal 4 karakter.");
      return;
    }
    if (form.nama.trim().length < 4) {
      setFormError("Nama lengkap minimal 4 karakter.");
      return;
    }
    if (form.password.length < 8) {
      setFormError("Password minimal 8 karakter.");
      return;
    }

    create.mutate(
      {
        username: form.username.trim(),
        password: form.password,
        nama_lengkap: form.nama.trim(),
        role: form.role,
        isSuperUser: canGrantSuperUser ? form.isSuperUser : undefined,
      },
      {
        onSuccess: () => {
          setForm({ ...EMPTY_FORM, role: form.role });
          setFormError("");
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col mx-4 lg:mx-6 gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Petugas</h1>
          <p className="text-muted-foreground">
            Pendaftaran akun petugas, hanya untuk admin
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          Masuk sebagai
          <Badge variant="outline">{user ? ROLE_LABELS[user.role] : ""}</Badge>
        </div>
      </div>

      <Card className="mx-4 lg:mx-6 max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="size-4" />
            Tambah Petugas
          </CardTitle>
          <CardDescription>
            Akun baru dapat dibuat oleh admin atau superuser. Petugas baru bisa
            langsung masuk setelah dibuat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pt-username">
                Username <span className="text-destructive">*</span>
              </Label>
              <Input
                id="pt-username"
                placeholder="Minimal 4 karakter"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-nama">
                Nama Lengkap <span className="text-destructive">*</span>
              </Label>
              <Input
                id="pt-nama"
                placeholder="Nama lengkap petugas"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pt-password">
                Password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="pt-password"
                type="password"
                placeholder="Minimal 8 karakter"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Peran <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.role}
                onValueChange={(v) =>
                  setForm({ ...form, role: v as PetugasRole })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ROLE_LABELS) as PetugasRole[]).map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {canGrantSuperUser && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="pt-superuser"
                  checked={form.isSuperUser}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isSuperUser: checked === true })
                  }
                />
                <Label htmlFor="pt-superuser" className="font-normal">
                  Jadikan superuser
                </Label>
              </div>
            )}

            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Menyimpan..." : "Tambah Petugas"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
