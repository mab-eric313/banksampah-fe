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
import { Skeleton } from "@/components/ui/skeleton";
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
import { useHargaSampah, usePricedJenisOptions } from "@/hooks/useHargaSampah";
import { useJenisSampahOptions } from "@/hooks/useJenisSampah";
import { usePengepulOptions } from "@/hooks/usePengepul";
import {
  formatRupiah,
  type HargaSampahRow,
  type HargaTipe,
} from "@/lib/types";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import * as React from "react";

const PAGE_SIZE = 10;

const EMPTY_HARGA_FORM = {
  idJenis: "",
  harga: "",
};

const LEVEL_LABEL: Record<HargaTipe, string> = {
  bsu: "BSU",
  bsi: "BSI",
  pengepul: "Pengepul",
};

// Row shapes differ per level, so the price column label follows the level.
const PRICE_LABEL: Record<HargaTipe, string> = {
  bsu: "Harga Nasabah",
  bsi: "Harga BSI",
  pengepul: "Harga Pengepul",
};

const HARGA_HINT: Record<HargaTipe, string> = {
  bsi: "Harga beli BSI dari BSU per satuan.",
  bsu: "Harga beli BSU dari nasabah per satuan.",
  pengepul: "Harga beli pengepul per satuan.",
};

// A BSI row can exist without a price row (left join), so null means unpriced.
function priceOf(item: HargaSampahRow): number | null {
  if ("harga_nasabah" in item) return Number(item.harga_nasabah);
  if ("harga_pengepul" in item) return Number(item.harga_pengepul);
  return item.harga_bsi == null ? null : Number(item.harga_bsi);
}

// The price row's own PK; only BSI rows can lack one entirely.
function hargaIdOf(item: HargaSampahRow): string | null {
  if ("harga_bsu_id" in item) return item.harga_bsu_id;
  if ("harga_pengepul_id" in item) return item.harga_pengepul_id;
  return item.harga_bsi_id;
}

type DeleteTarget = {
  id: string;
  nama: string;
  owner?: string;
};

export function HargaSampahPage() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  // Two-step picker: level first, then the bank that owns the prices.
  const [level, setLevel] = React.useState<HargaTipe | "">("");
  const [selectedId, setSelectedId] = React.useState("");
  const [showHargaDialog, setShowHargaDialog] = React.useState(false);
  const [hargaForm, setHargaForm] = React.useState(EMPTY_HARGA_FORM);
  const [hargaError, setHargaError] = React.useState("");
  // Price rows are edited in place; the target holds only what the form needs.
  const [editHargaTarget, setEditHargaTarget] = React.useState<{
    id: string;
    nama: string;
  } | null>(null);
  const [editHargaValue, setEditHargaValue] = React.useState("");
  const [editHargaError, setEditHargaError] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<DeleteTarget | null>(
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
    createHarga,
    updateHarga,
    removeHarga,
  } = useHargaSampah({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
    tipe: level || undefined,
    idRef: selectedId || undefined,
  });
  const {
    options: bankOptions,
    isLoading: bankLoading,
    isError: bankError,
    refetch: refetchBank,
  } = useBankSampahOptions();
  const {
    options: pengepulOptions,
    isLoading: pengepulLoading,
    isError: pengepulError,
    refetch: refetchPengepul,
  } = usePengepulOptions();
  const {
    options: jsOptions,
    isLoading: jsLoading,
    isError: jsError,
    refetch: refetchJs,
  } = useJenisSampahOptions();
  const {
    pricedNames,
    isLoading: pricedLoading,
    refetch: refetchPriced,
  } = usePricedJenisOptions({
    tipe: level || undefined,
    idRef: selectedId || undefined,
  });

  // Falling off the last page after a delete would show an empty table.
  React.useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  // A new search or bank must start from the first page of the filtered set.
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedId]);

  // A level switch invalidates the bank picked for the previous level.
  React.useEffect(() => {
    setSelectedId("");
  }, [level]);

  // Pengepul lives outside bank_sampah, so its options come from elsewhere.
  const choices = React.useMemo(() => {
    if (!level) return [];
    if (level === "pengepul") {
      return pengepulOptions.map(({ id, nama }) => ({ id, nama }));
    }
    return bankOptions
      .filter((option) => option.tipe === level)
      .map(({ id, nama }) => ({ id, nama }));
  }, [level, bankOptions, pengepulOptions]);

  const choicesLoading =
    (level === "pengepul" ? pengepulLoading : bankLoading) && !choices.length;
  const choicesError = level === "pengepul" ? pengepulError : bankError;
  const optionsReady = !!level && !!selectedId;
  const showStatus = level === "bsu" || level === "pengepul";
  const isBsi = level === "bsi";
  const colCount = 3 + (showStatus ? 1 : 0) + 1 + 1;

  // Hide jenis that already have a price for this owner, even on other pages.
  const hargaChoices = jsOptions.filter(
    (option) => !pricedNames.has(option.nama_sampah),
  );

  const handleDelete = () => {
    if (!deleteTarget || !level) return;
    removeHarga.mutate(
      { tipe: level, id: deleteTarget.id },
      { onSuccess: () => setDeleteTarget(null) },
    );
  };

  const openCreateHarga = () => {
    setHargaForm(EMPTY_HARGA_FORM);
    setHargaError("");
    setShowHargaDialog(true);
  };

  const openEditHarga = (item: HargaSampahRow, id: string) => {
    if (!id) return;
    setEditHargaTarget({ id, nama: item.nama_sampah });
    setEditHargaValue(String(priceOf(item) ?? 0));
    setEditHargaError("");
  };

  const handleSubmitEditHarga = (e: React.FormEvent) => {
    e.preventDefault();
    setEditHargaError("");

    const harga = Number(editHargaValue);
    if (!Number.isFinite(harga) || harga <= 0) {
      setEditHargaError("Harga harus angka lebih dari 0.");
      return;
    }
    if (!editHargaTarget || !level) return;

    updateHarga.mutate(
      { tipe: level, id: editHargaTarget.id, harga },
      { onSuccess: () => setEditHargaTarget(null) },
    );
  };

  const handleSubmitHarga = (e: React.FormEvent) => {
    e.preventDefault();
    setHargaError("");

    if (!hargaForm.idJenis) {
      setHargaError("Pilih jenis sampah terlebih dahulu.");
      return;
    }

    const harga = Number(hargaForm.harga);
    if (!Number.isFinite(harga) || harga <= 0) {
      setHargaError("Harga harus angka lebih dari 0.");
      return;
    }

    if (!selectedId || !level) return;

    createHarga.mutate(
      {
        tipe: level,
        idRef: selectedId,
        idJenis: hargaForm.idJenis,
        harga,
      },
      { onSuccess: () => setShowHargaDialog(false) },
    );
  };

  const hargaBusy = createHarga.isPending;
  const editHargaBusy = updateHarga.isPending;
  const deleteBusy = removeHarga.isPending;

  const bankPlaceholder = !level
    ? "Pilih tingkat dulu"
    : `Pilih ${LEVEL_LABEL[level]}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col mx-4 lg:mx-6 gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Harga Sampah</h1>
          <p className="text-muted-foreground">
            Harga jenis sampah per bank sampah dan pengepul
          </p>
        </div>
        {level && (
          <Button onClick={openCreateHarga} disabled={!selectedId}>
            <Plus />
            Tambah Harga
          </Button>
        )}
      </div>

      <Card className="mx-4 lg:mx-6">
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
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
          <Select
            value={level}
            onValueChange={(value) => setLevel(value as HargaTipe)}
          >
            <SelectTrigger className="w-full sm:w-44" aria-label="Pilih tingkat">
              <SelectValue placeholder="Pilih tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bsu">BSU</SelectItem>
              <SelectItem value="bsi">BSI</SelectItem>
              <SelectItem value="pengepul">Pengepul</SelectItem>
            </SelectContent>
          </Select>
          <div className="w-full sm:w-52">
            <Select
              value={selectedId}
              onValueChange={setSelectedId}
              disabled={!level || choicesLoading || choicesError}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Pilih bank sampah"
              >
                <SelectValue placeholder={bankPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {choices.map((choice) => (
                  <SelectItem key={choice.id} value={choice.id}>
                    {choice.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {level && choicesLoading && (
              <p className="mt-1 text-xs text-muted-foreground">
                Memuat daftar {LEVEL_LABEL[level]}...
              </p>
            )}
            {level && !choicesLoading && choices.length === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Belum ada {LEVEL_LABEL[level]} terdaftar.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mx-4 lg:mx-6 text-sm text-muted-foreground">
        Menampilkan{" "}
        <span className="font-medium text-foreground">{records.length}</span>{" "}
        dari <span className="font-medium text-foreground">{total}</span>{" "}
        {isBsi ? "jenis sampah" : "harga"}
      </div>

      {optionsReady && (
        <p className="mx-4 lg:mx-6 text-xs text-muted-foreground">
          Harga dapat ditambah, diubah, dan dihapus.
        </p>
      )}

      {isError || jsError || bankError || pengepulError ? (
        <div className="mx-4 lg:mx-6 rounded-lg border border-destructive/40 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">Gagal memuat data harga.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              refetch();
              refetchJs();
              refetchBank();
              refetchPengepul();
              refetchPriced();
            }}
          >
            Coba Lagi
          </Button>
        </div>
      ) : !level ? (
        <div className="mx-4 lg:mx-6 rounded-lg border p-12 text-center text-sm text-muted-foreground">
          Pilih tingkat bank sampah (BSU, BSI, atau Pengepul) untuk melihat
          daftar harga.
        </div>
      ) : !selectedId ? (
        <div className="mx-4 lg:mx-6 rounded-lg border p-12 text-center text-sm text-muted-foreground">
          Pilih {LEVEL_LABEL[level]} terlebih dahulu untuk melihat daftar harga.
        </div>
      ) : (
        <div className="mx-4 lg:mx-6 rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Satuan</TableHead>
                {showStatus && <TableHead>Status</TableHead>}
                <TableHead className="text-right">{PRICE_LABEL[level]}</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, rowIndex) => (
                  <TableRow key={`skeleton-${rowIndex}`}>
                    {Array.from({ length: colCount }).map((__, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={colCount}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {isBsi
                      ? "Belum ada jenis sampah. Tambahkan lewat menu Jenis Sampah."
                      : `Belum ada harga untuk ${LEVEL_LABEL[level]} ini.`}
                  </TableCell>
                </TableRow>
              ) : (
                records.map((item) => {
                  const status = "status" in item ? item.status : null;
                  const hargaId = hargaIdOf(item);
                  const harga = priceOf(item);
                  const owner =
                    "pengepul_nama" in item
                      ? item.pengepul_nama
                      : "bank_sampah_nama" in item
                        ? item.bank_sampah_nama
                        : null;
                  return (
                    <TableRow
                      key={"id" in item ? item.id : item.nama_sampah}
                    >
                      <TableCell className="font-medium">
                        {item.nama_sampah}
                      </TableCell>
                      <TableCell className="max-w-48 truncate text-muted-foreground">
                        {item.deskripsi ?? "-"}
                      </TableCell>
                      <TableCell>{item.satuan}</TableCell>
                      {showStatus && status && (
                        <TableCell>
                          <Badge
                            variant={
                              status === "aktif" ? "secondary" : "outline"
                            }
                          >
                            {status === "aktif" ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        {harga === null ? (
                          <span className="text-muted-foreground">
                            Belum ada harga
                          </span>
                        ) : (
                          formatRupiah(harga)
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={
                              !hargaId ||
                              isFetching ||
                              editHargaBusy ||
                              deleteBusy
                            }
                            onClick={() => openEditHarga(item, hargaId ?? "")}
                            aria-label={`Edit harga ${item.nama_sampah}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={
                              !hargaId ||
                              isFetching ||
                              editHargaBusy ||
                              deleteBusy
                            }
                            onClick={() =>
                              setDeleteTarget({
                                id: hargaId ?? "",
                                nama: item.nama_sampah,
                                owner: owner ?? undefined,
                              })
                            }
                            aria-label={`Hapus harga ${item.nama_sampah}`}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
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

      <Dialog open={showHargaDialog} onOpenChange={setShowHargaDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Tambah Harga {level ? LEVEL_LABEL[level] : ""}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitHarga} className="space-y-4">
            <div className="space-y-1.5">
              <Label>
                Jenis Sampah <span className="text-destructive">*</span>
              </Label>
              <Select
                value={hargaForm.idJenis}
                onValueChange={(value) =>
                  setHargaForm({ ...hargaForm, idJenis: value })
                }
              >
                <SelectTrigger className="w-full" aria-label="Pilih jenis sampah">
                  <SelectValue placeholder="Pilih jenis sampah" />
                </SelectTrigger>
                <SelectContent>
                  {hargaChoices.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.nama_sampah}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {jsLoading && (
                <p className="text-xs text-muted-foreground">
                  Memuat daftar jenis sampah...
                </p>
              )}
              {!jsLoading && !pricedLoading && hargaChoices.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  {isBsi
                    ? "Semua jenis sampah sudah punya harga di bank ini."
                    : "Belum ada jenis sampah yang bisa diberi harga."}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-harga-baru">
                {level ? PRICE_LABEL[level] : "Harga"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="js-harga-baru"
                type="number"
                min="1"
                step="any"
                placeholder="contoh: 1500"
                value={hargaForm.harga}
                onChange={(e) =>
                  setHargaForm({ ...hargaForm, harga: e.target.value })
                }
                required
              />
              <p className="text-xs text-muted-foreground">
                {level ? HARGA_HINT[level] : ""}
              </p>
            </div>
            {hargaError && (
              <p className="text-sm text-destructive">{hargaError}</p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowHargaDialog(false)}
                disabled={hargaBusy}
              >
                Batal
              </Button>
              <Button type="submit" disabled={hargaBusy}>
                {hargaBusy ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editHargaTarget}
        onOpenChange={(open) => {
          if (!open && !editHargaBusy) setEditHargaTarget(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Edit Harga {level ? LEVEL_LABEL[level] : ""}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitEditHarga} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="js-harga-edit">Jenis Sampah</Label>
              <Input
                id="js-harga-edit"
                value={editHargaTarget?.nama ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-harga-editnilai">
                {level ? PRICE_LABEL[level] : "Harga"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="js-harga-editnilai"
                type="number"
                min="1"
                step="any"
                placeholder="contoh: 1500"
                value={editHargaValue}
                onChange={(e) => setEditHargaValue(e.target.value)}
                required
                autoFocus
              />
            </div>
            {editHargaError && (
              <p className="text-sm text-destructive">{editHargaError}</p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditHargaTarget(null)}
                disabled={editHargaBusy}
              >
                Batal
              </Button>
              <Button type="submit" disabled={editHargaBusy}>
                {editHargaBusy ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteBusy) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Trash2 className="size-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
            <AlertDialogDescription>
              Harga <strong>{deleteTarget?.nama}</strong>
              {deleteTarget?.owner ? ` di ${deleteTarget.owner}` : ""} akan
              dihapus permanen. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteBusy}
            >
              {deleteBusy ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
