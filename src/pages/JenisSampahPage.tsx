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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useJenisSampah } from "@/hooks/useJenisSampah";
import { formatRupiah, type JenisSampah } from "@/lib/types";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import * as React from "react";

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  nama: "",
  deskripsi: "",
  satuan: "kg",
  hargaBsi: "",
};

export function JenisSampahPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [showDialog, setShowDialog] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<JenisSampah | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<JenisSampah | null>(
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
  } = useJenisSampah({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
  });

  // Falling off the last page after a delete would show an empty table.
  React.useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  // A new search must start from the first page of the filtered set.
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const openCreate = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowDialog(true);
  };

  const openEdit = (item: JenisSampah) => {
    setEditTarget(item);
    setForm({
      nama: item.nama_sampah,
      deskripsi: item.deskripsi ?? "",
      satuan: item.satuan,
      hargaBsi: String(Number(item.harga_bsi)),
    });
    setFormError("");
    setShowDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (form.nama.trim().length < 2) {
      setFormError("Nama sampah minimal 2 karakter.");
      return;
    }

    const deskripsi = form.deskripsi.trim();
    if (deskripsi && deskripsi.length < 2) {
      setFormError("Deskripsi minimal 2 karakter.");
      return;
    }

    const hargaBsi = Number(form.hargaBsi);
    if (!Number.isFinite(hargaBsi) || hargaBsi <= 0) {
      setFormError("Harga BSI harus angka lebih dari 0.");
      return;
    }

    const payload = {
      nama_sampah: form.nama.trim(),
      satuan: form.satuan.trim() || "kg",
      harga_bsi: hargaBsi,
    };

    if (editTarget) {
      // Update accepts null to clear deskripsi; create does not.
      update.mutate(
        {
          id: editTarget.id,
          payload: { ...payload, deskripsi: deskripsi || null },
        },
        { onSuccess: () => setShowDialog(false) },
      );
      return;
    }

    create.mutate(
      { ...payload, deskripsi: deskripsi || undefined },
      { onSuccess: () => setShowDialog(false) },
    );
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
          <h1 className="text-2xl font-bold tracking-tight">Jenis Sampah</h1>
          <p className="text-muted-foreground">
            Master jenis sampah dan harga beli BSI
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus />
          Tambah Jenis Sampah
        </Button>
      </div>

      <Card className="mx-4 lg:mx-6">
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama atau deskripsi sampah..."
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
        </CardContent>
      </Card>

      <div className="mx-4 lg:mx-6 text-sm text-muted-foreground">
        Menampilkan{" "}
        <span className="font-medium text-foreground">{records.length}</span>{" "}
        dari <span className="font-medium text-foreground">{total}</span> jenis
        sampah
      </div>

      {isError ? (
        <div className="mx-4 lg:mx-6 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">
            Gagal memuat data jenis sampah.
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
                <TableHead>Deskripsi</TableHead>
                <TableHead>Satuan</TableHead>
                <TableHead className="text-right">Harga BSI</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, rowIndex) => (
                  <TableRow key={`skeleton-${rowIndex}`}>
                    {Array.from({ length: 5 }).map((__, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Data jenis sampah tidak ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.nama_sampah}
                    </TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">
                      {item.deskripsi ?? "-"}
                    </TableCell>
                    <TableCell>{item.satuan}</TableCell>
                    <TableCell className="text-right">
                      {formatRupiah(Number(item.harga_bsi))}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isFetching || remove.isPending}
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.nama_sampah}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isFetching || remove.isPending}
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.nama_sampah}`}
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
              {editTarget ? "Edit Jenis Sampah" : "Tambah Jenis Sampah"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="js-nama">
                Nama Sampah <span className="text-destructive">*</span>
              </Label>
              <Input
                id="js-nama"
                placeholder="contoh: Kardus"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-deskripsi">Deskripsi</Label>
              <Textarea
                id="js-deskripsi"
                placeholder="Deskripsi singkat (opsional)"
                value={form.deskripsi}
                onChange={(e) =>
                  setForm({ ...form, deskripsi: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-satuan">Satuan</Label>
              <Input
                id="js-satuan"
                placeholder="kg"
                value={form.satuan}
                onChange={(e) => setForm({ ...form, satuan: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-harga-bsi">
                Harga BSI <span className="text-destructive">*</span>
              </Label>
              <Input
                id="js-harga-bsi"
                type="number"
                min="1"
                step="any"
                placeholder="contoh: 1500"
                value={form.hargaBsi}
                onChange={(e) => setForm({ ...form, hargaBsi: e.target.value })}
                required
              />
              <p className="text-xs text-muted-foreground">
                Harga beli BSI dari BSU per satuan.
              </p>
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
              Jenis sampah <strong>{deleteTarget?.nama_sampah}</strong> akan
              dihapus permanen. Lanjutkan?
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
