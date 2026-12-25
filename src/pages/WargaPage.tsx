import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBankSampahOptions } from "@/hooks/useBankSampah";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useWarga } from "@/hooks/useWarga";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatRupiah,
  TIPE_LABELS,
  type Warga,
  type WargaUpdatePayload,
} from "@/lib/types";
import { Pencil, Plus, Search, X } from "lucide-react";
import * as React from "react";

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  nama: "",
  kontak: "",
  alamat: "",
  idBankSampah: "",
};

export function WargaPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [unitFilter, setUnitFilter] = React.useState("all");
  const [showDialog, setShowDialog] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<Warga | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const debouncedSearch = useDebouncedValue(search);

  const {
    records,
    meta,
    total,
    totalPages,
    isLoading,
    isFetching,
    isError,
    refetch,
    create,
    update,
  } = useWarga({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
    idBankSampah: unitFilter === "all" ? undefined : unitFilter,
  });
  const { options, isError: optionsError } = useBankSampahOptions();

  // Falling off the last page after a delete would show an empty table.
  React.useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  // A new search or unit filter must start from the first filtered page.
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, unitFilter]);

  const openCreate = () => {
    setEditTarget(null);
    setForm({
      ...EMPTY_FORM,
      // Most users register warga at their own unit, so preselect the first one.
      idBankSampah: options[0]?.id ?? "",
    });
    setFormError("");
    setShowDialog(true);
  };

  const openEdit = (item: Warga) => {
    setEditTarget(item);
    setForm({
      nama: item.nama_lengkap ?? "",
      kontak: item.kontak ?? "",
      alamat: item.alamat ?? "",
      idBankSampah: item.id_bank_sampah,
    });
    setFormError("");
    setShowDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (form.nama.trim().length < 2) {
      setFormError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (form.alamat.trim() && form.alamat.trim().length < 4) {
      setFormError("Alamat minimal 4 karakter.");
      return;
    }
    if (!form.idBankSampah) {
      setFormError("Bank sampah unit wajib dipilih.");
      return;
    }

    if (editTarget) {
      const payload: WargaUpdatePayload = {
        nama_lengkap: form.nama.trim(),
        alamat: form.alamat.trim() || null,
        kontak: form.kontak.trim() || null,
        id_bank_sampah: form.idBankSampah,
      };
      update.mutate(
        { id: editTarget.id, payload },
        { onSuccess: () => setShowDialog(false) },
      );
      return;
    }

    create.mutate(
      {
        nama_lengkap: form.nama.trim(),
        alamat: form.alamat.trim() || undefined,
        kontak: form.kontak.trim() || undefined,
        id_bank_sampah: form.idBankSampah,
      },
      { onSuccess: () => setShowDialog(false) },
    );
  };

  const busy = create.isPending || update.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col mx-4 lg:mx-6 gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Warga</h1>
          <p className="text-muted-foreground">
            Nasabah yang terdaftar pada tiap bank sampah unit
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus />
          Tambah Warga
        </Button>
      </div>

      <Card className="mx-4 lg:mx-6">
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama, alamat, kontak, atau unit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <Select value={unitFilter} onValueChange={setUnitFilter}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Bank Sampah</SelectItem>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="mx-4 lg:mx-6 text-sm text-muted-foreground">
        Menampilkan{" "}
        <span className="font-medium text-foreground">{records.length}</span>{" "}
        dari <span className="font-medium text-foreground">{total}</span> warga
      </div>

      {isError || optionsError ? (
        <div className="mx-4 lg:mx-6 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">Gagal memuat data warga.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => refetch()}
          >
            Coba Lagi
          </Button>
        </div>
      ) : (
        <div className="mx-4 lg:mx-6 rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Bank Sampah Unit</TableHead>
                <TableHead>Kontak</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, rowIndex) => (
                  <TableRow key={`skeleton-${rowIndex}`}>
                    {Array.from({ length: 7 }).map((__, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Data warga tidak ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.nama_lengkap ?? "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span>{item.bank_sampah?.nama ?? "-"}</span>
                        {item.bank_sampah && (
                          <Badge
                            variant="outline"
                            className="w-fit text-[10px] leading-none"
                          >
                            {item.bank_sampah.tipe.toUpperCase()}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{item.kontak ?? "-"}</TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {item.alamat ?? "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatRupiah(Number(item.saldo))}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === "aktif" ? "secondary" : "outline"
                        }
                      >
                        {item.status === "aktif" ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isFetching}
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.nama_lengkap ?? ""}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="mx-4 lg:mx-6 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Halaman {meta?.page ?? page} dari {Math.max(totalPages, 1)}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isFetching}
            onClick={() => setPage((p) => p - 1)}
          >
            Sebelumnya
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            Berikutnya
          </Button>
        </div>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editTarget ? "Edit Warga" : "Tambah Warga"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="wg-nama">
                Nama Lengkap <span className="text-destructive">*</span>
              </Label>
              <Input
                id="wg-nama"
                placeholder="contoh: Budi Santoso"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Bank Sampah Unit <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.idBankSampah}
                onValueChange={(v) => setForm({ ...form, idBankSampah: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih bank sampah unit" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.nama} ({TIPE_LABELS[option.tipe]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wg-kontak">Kontak</Label>
              <Input
                id="wg-kontak"
                placeholder="contoh: 081234567890"
                value={form.kontak}
                onChange={(e) => setForm({ ...form, kontak: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wg-alamat">Alamat</Label>
              <Input
                id="wg-alamat"
                placeholder="Alamat rumah (opsional)"
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              />
            </div>
            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
                disabled={busy}
              >
                Batal
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
