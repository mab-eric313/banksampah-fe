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
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useBankSampah } from "@/hooks/useBankSampah";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatRupiah,
  TIPE_LABELS,
  type BankSampah,
  type BankSampahTipe,
} from "@/lib/types";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import * as React from "react";

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  nama: "",
  tipe: "bsu" as BankSampahTipe,
  alamat: "",
  kontak: "",
};

export function BankSampahPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [tipeFilter, setTipeFilter] = React.useState<"all" | BankSampahTipe>(
    "all",
  );
  const [showDialog, setShowDialog] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<BankSampah | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<BankSampah | null>(
    null,
  );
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
    remove,
  } = useBankSampah({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
    tipe: tipeFilter === "all" ? undefined : tipeFilter,
  });

  // Falling off the last page after a delete would show an empty table.
  React.useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  // A new search or tipe filter must start from the first filtered page.
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, tipeFilter]);

  const openCreate = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowDialog(true);
  };

  const openEdit = (item: BankSampah) => {
    setEditTarget(item);
    setForm({
      nama: item.nama,
      tipe: item.tipe,
      alamat: item.alamat ?? "",
      kontak: item.kontak ?? "",
    });
    setFormError("");
    setShowDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (form.nama.trim().length < 1) {
      setFormError("Nama bank sampah tidak boleh kosong.");
      return;
    }
    if (form.alamat.trim() && form.alamat.trim().length < 4) {
      setFormError("Alamat minimal 4 karakter.");
      return;
    }
    if (form.kontak.trim() && form.kontak.trim().length < 4) {
      setFormError("Kontak minimal 4 karakter.");
      return;
    }

    const payload = {
      nama: form.nama.trim(),
      tipe: form.tipe,
      alamat: form.alamat.trim() || undefined,
      kontak: form.kontak.trim() || undefined,
    };

    if (editTarget) {
      update.mutate(
        { id: editTarget.id, payload },
        { onSuccess: () => setShowDialog(false) },
      );
      return;
    }

    create.mutate(payload, { onSuccess: () => setShowDialog(false) });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const busy = create.isPending || update.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col mx-4 lg:mx-6 gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bank Sampah</h1>
          <p className="text-muted-foreground">
            Bank Sampah Unit (BSU) dan Bank Sampah Induk (BSI)
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus />
          Tambah Bank Sampah
        </Button>
      </div>

      <Card className="mx-4 lg:mx-6">
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama, alamat, atau kontak..."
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
          <Select
            value={tipeFilter}
            onValueChange={(v) => setTipeFilter(v as "all" | BankSampahTipe)}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem value="bsu">{TIPE_LABELS.bsu}</SelectItem>
              <SelectItem value="bsi">{TIPE_LABELS.bsi}</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="mx-4 lg:mx-6 text-sm text-muted-foreground">
        Menampilkan{" "}
        <span className="font-medium text-foreground">{records.length}</span>{" "}
        dari <span className="font-medium text-foreground">{total}</span> bank
        sampah
      </div>

      {isError ? (
        <div className="mx-4 lg:mx-6 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">
            Gagal memuat data bank sampah.
          </p>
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
                <TableHead>Tipe</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Kontak</TableHead>
                <TableHead className="text-right">Saldo Kas</TableHead>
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
                    Data bank sampah tidak ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.nama}</TableCell>
                    <TableCell>
                      <Badge
                        variant={item.tipe === "bsi" ? "default" : "secondary"}
                      >
                        {item.tipe.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {item.alamat ?? "-"}
                    </TableCell>
                    <TableCell>{item.kontak ?? "-"}</TableCell>
                    <TableCell className="text-right">
                      {formatRupiah(Number(item.saldo_kas))}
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
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isFetching || remove.isPending}
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.nama}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isFetching || remove.isPending}
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.nama}`}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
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
              {editTarget ? "Edit Bank Sampah" : "Tambah Bank Sampah"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bs-nama">
                Nama <span className="text-destructive">*</span>
              </Label>
              <Input
                id="bs-nama"
                placeholder="contoh: BSU Dewi Srikandi"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Tipe <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.tipe}
                onValueChange={(v) =>
                  setForm({ ...form, tipe: v as BankSampahTipe })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bsu">{TIPE_LABELS.bsu}</SelectItem>
                  <SelectItem value="bsi">{TIPE_LABELS.bsi}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bs-alamat">Alamat</Label>
              <Input
                id="bs-alamat"
                placeholder="Alamat bank sampah (opsional)"
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bs-kontak">Kontak</Label>
              <Input
                id="bs-kontak"
                placeholder="contoh: 081234567890"
                value={form.kontak}
                onChange={(e) => setForm({ ...form, kontak: e.target.value })}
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

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Trash2 className="size-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
            <AlertDialogDescription>
              Bank sampah <strong>{deleteTarget?.nama}</strong> akan dihapus
              permanen. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={remove.isPending}
            >
              {remove.isPending ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
