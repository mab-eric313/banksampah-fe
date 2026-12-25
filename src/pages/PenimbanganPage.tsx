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
import { useAuth } from "@/hooks/useAuth";
import { useBankSampahOptions } from "@/hooks/useBankSampah";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useJenisSampahOptions } from "@/hooks/useJenisSampah";
import {
  useCatatPenimbangan,
  useHargaBsuOptions,
  useWargaOptions,
} from "@/hooks/usePenimbangan";
import {
  formatRupiah,
  type CatatPenimbanganResult,
  type Warga,
} from "@/lib/types";
import {
  IconBrandWhatsapp,
  IconPrinter,
  IconReceipt,
  IconScale,
} from "@tabler/icons-react";
import { LayoutGrid, List, Minus, Plus, Search, Trash2, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

type CartItem = {
  idJenis: string;
  nama: string;
  satuan: string;
  harga: number;
  kg: number;
};

type JenisCard = {
  id: string;
  nama_sampah: string;
  satuan: string;
  harga: number | null;
};

type Receipt = {
  result: CatatPenimbanganResult;
  bsuNama: string;
  warga: Warga;
  items: CartItem[];
  totalBerat: number;
  totalNilai: number;
};

function formatTanggal(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function formatKg(kg: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(
    kg,
  );
}

function roundKg(kg: number): number {
  return Math.round(kg * 10) / 10;
}

function whatsappLink(receipt: Receipt): string | null {
  const digits = (receipt.warga.kontak ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const lines = [
    "*Bukti Setor Sampah*",
    `No: ${receipt.result.penimbangan.id}`,
    `Tanggal: ${formatTanggal(receipt.result.penimbangan.tanggal)}`,
    `BSU: ${receipt.bsuNama}`,
    `Warga: ${receipt.warga.nama_lengkap ?? "-"}`,
    "",
    ...receipt.items.map(
      (item) =>
        `${item.nama}: ${formatKg(item.kg)} ${item.satuan} x ${formatRupiah(item.harga)} = ${formatRupiah(item.kg * item.harga)}`,
    ),
    "",
    `Total Berat: ${formatKg(receipt.totalBerat)} kg`,
    `Total Nilai: ${formatRupiah(receipt.totalNilai)}`,
  ];
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function PenimbanganPage() {
  const { user } = useAuth();
  const [selectedBsuId, setSelectedBsuId] = React.useState("");
  const [selectedWarga, setSelectedWarga] = React.useState<Warga | null>(null);
  const [showWargaDialog, setShowWargaDialog] = React.useState(false);
  const [wargaSearch, setWargaSearch] = React.useState("");
  const [jenisSearch, setJenisSearch] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"kartu" | "tabel">("kartu");
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [receipt, setReceipt] = React.useState<Receipt | null>(null);
  const [riwayat, setRiwayat] = React.useState<Receipt[]>([]);
  const [showRiwayat, setShowRiwayat] = React.useState(false);
  const debouncedWargaSearch = useDebouncedValue(wargaSearch);
  const kgRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  const {
    options: bankOptions,
    isLoading: bankLoading,
    isError: bankError,
    refetch: refetchBank,
  } = useBankSampahOptions();
  const {
    options: jsOptions,
    isLoading: jsLoading,
    isError: jsError,
    refetch: refetchJs,
  } = useJenisSampahOptions();
  const {
    prices,
    isLoading: priceLoading,
    isError: priceError,
    refetch: refetchPrices,
  } = useHargaBsuOptions(selectedBsuId || undefined);
  const {
    options: wargaOptions,
    isLoading: wargaLoading,
    isError: wargaError,
    refetch: refetchWarga,
  } = useWargaOptions({
    idBankSampah: selectedBsuId || undefined,
    search: debouncedWargaSearch,
  });
  const catat = useCatatPenimbangan();

  const bsuOptions = React.useMemo(
    () => bankOptions.filter((option) => option.tipe === "bsu"),
    [bankOptions],
  );
  // A petugas tied to one BSU must not record transactions for another unit.
  const lockedBsuId =
    user?.id_bank_sampah &&
    bsuOptions.some((option) => option.id === user.id_bank_sampah)
      ? user.id_bank_sampah
      : "";
  const selectedBsu = bsuOptions.find((option) => option.id === selectedBsuId);

  React.useEffect(() => {
    if (lockedBsuId) setSelectedBsuId(lockedBsuId);
  }, [lockedBsuId]);

  // Prices and warga belong to one BSU, so switching units clears the form.
  React.useEffect(() => {
    setSelectedWarga(null);
    setCart([]);
    setWargaSearch("");
    setJenisSearch("");
  }, [selectedBsuId]);

  const priceByJenis = React.useMemo(
    () =>
      new Map(
        prices.map((price) => [
          price.jenis_sampah_id,
          Number(price.harga_nasabah),
        ]),
      ),
    [prices],
  );

  const jenisCards = React.useMemo<JenisCard[]>(() => {
    const term = jenisSearch.trim().toLowerCase();
    return jsOptions
      .filter(
        (jenis) =>
          !term || jenis.nama_sampah.toLowerCase().includes(term),
      )
      .map((jenis) => ({
        id: jenis.id,
        nama_sampah: jenis.nama_sampah,
        satuan: jenis.satuan,
        harga: priceByJenis.get(jenis.id) ?? null,
      }));
  }, [jsOptions, jenisSearch, priceByJenis]);

  // Many jenis are faster to scan in compact table mode on touch screens.
  React.useEffect(() => {
    setViewMode(jsOptions.length > 10 ? "tabel" : "kartu");
  }, [selectedBsuId, jsOptions.length]);

  const cartIds = React.useMemo(
    () => new Set(cart.map((item) => item.idJenis)),
    [cart],
  );
  const totalBerat = cart.reduce((sum, item) => sum + item.kg, 0);
  const totalNilai = cart.reduce(
    (sum, item) => sum + item.kg * item.harga,
    0,
  );
  const waUrl = receipt ? whatsappLink(receipt) : null;

  const handleSelectBsu = (id: string) => setSelectedBsuId(id);

  const handleSelectWarga = (warga: Warga) => {
    setSelectedWarga(warga);
    setShowWargaDialog(false);
    setWargaSearch("");
  };

  // Clicking an existing card focuses its weight input instead of adding a duplicate row.
  const handleAddJenis = (jenis: JenisCard) => {
    if (jenis.harga === null) return;
    if (cartIds.has(jenis.id)) {
      kgRefs.current[jenis.id]?.focus();
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        idJenis: jenis.id,
        nama: jenis.nama_sampah,
        satuan: jenis.satuan,
        harga: jenis.harga as number,
        kg: 1,
      },
    ]);
  };

  const handleChangeKg = (idJenis: string, raw: string) => {
    const kg = raw === "" ? 0 : Number(raw);
    if (!Number.isFinite(kg) || kg < 0) return;
    setCart((prev) =>
      prev.map((item) =>
        item.idJenis === idJenis ? { ...item, kg } : item,
      ),
    );
  };

  const handleStepKg = (idJenis: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.idJenis === idJenis
          ? { ...item, kg: Math.max(0, roundKg(item.kg + delta)) }
          : item,
      ),
    );
  };

  const handleRemoveItem = (idJenis: string) => {
    setCart((prev) => prev.filter((item) => item.idJenis !== idJenis));
  };

  const handleSubmitPenimbangan = () => {
    if (!selectedBsuId || !selectedWarga || cart.length === 0) return;
    const invalid = cart.find((item) => item.kg <= 0);
    if (invalid) {
      toast.error(`Berat ${invalid.nama} harus lebih dari 0.`);
      return;
    }

    catat.mutate(
      {
        id_warga: selectedWarga.id,
        id_bank_sampah: selectedBsuId,
        items: cart.map((item) => ({
          id_jenis_sampah: item.idJenis,
          kg: item.kg,
        })),
      },
      {
        onSuccess: (result) => {
          const snapshot: Receipt = {
            result,
            bsuNama: selectedBsu?.nama ?? "",
            warga: selectedWarga,
            items: cart,
            totalBerat,
            totalNilai: Number(result.penimbangan.total_harga),
          };
          setReceipt(snapshot);
          setRiwayat((prev) => [snapshot, ...prev]);
          setCart([]);
        },
      },
    );
  };

  // Keep the receipt usable after switching to the next warga.
  const handleTransaksiBaru = () => {
    setReceipt(null);
    setSelectedWarga(null);
    setCart([]);
  };

  const handlePrintStruk = () => window.print();

  const handleRetryData = () => {
    refetchBank();
    refetchJs();
    refetchPrices();
    refetchWarga();
  };

  const dataError = bankError || jsError || priceError || wargaError;
  const optionsReady = !!selectedBsuId && !!selectedWarga;

  return (
    <div className="space-y-6">
      <div className="flex flex-col mx-4 lg:mx-6 gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Catat Penimbangan
          </h1>
          <p className="text-muted-foreground">
            Transaksi setor sampah warga ke Bank Sampah Unit
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowRiwayat(true)}>
          <IconReceipt className="size-4" />
          Riwayat Penimbangan
          {riwayat.length > 0 && (
            <Badge variant="secondary">{riwayat.length}</Badge>
          )}
        </Button>
      </div>

      {dataError && (
        <div className="mx-4 lg:mx-6 rounded-lg border border-destructive/40 bg-destructive/5 p-4 flex items-center justify-between gap-3">
          <p className="text-sm text-destructive">
            Sebagian data gagal dimuat. Periksa koneksi lalu coba lagi.
          </p>
          <Button variant="outline" size="sm" onClick={handleRetryData}>
            Coba Lagi
          </Button>
        </div>
      )}

      <Card className="mx-4 lg:mx-6">
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="penimbangan-bsu">1. Pilih BSU</Label>
            <Select
              value={selectedBsuId}
              onValueChange={handleSelectBsu}
              disabled={!!lockedBsuId || bankLoading || bsuOptions.length === 0}
            >
              <SelectTrigger id="penimbangan-bsu" className="w-full">
                <SelectValue placeholder="Pilih BSU" />
              </SelectTrigger>
              <SelectContent>
                {bsuOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {lockedBsuId
                ? "Terkunci ke BSU akun petugas ini."
                : "Harga nasabah otomatis mengikuti BSU terpilih."}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>2. Cari Warga</Label>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start font-normal"
              disabled={!selectedBsuId}
              onClick={() => setShowWargaDialog(true)}
            >
              <Search className="size-4 text-muted-foreground" />
              <span className={selectedWarga ? "" : "text-muted-foreground"}>
                {selectedWarga?.nama_lengkap ??
                  "Cari nama, alamat, atau kontak warga..."}
              </span>
            </Button>
            <p className="text-xs text-muted-foreground">
              {selectedWarga
                ? `Saldo: ${formatRupiah(Number(selectedWarga.saldo))}`
                : "Pilih warga terdaftar di BSU ini."}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="mx-4 lg:mx-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        <div className="space-y-4 min-w-0">
          <Card>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Cari jenis sampah..."
                    value={jenisSearch}
                    onChange={(e) => setJenisSearch(e.target.value)}
                    className="pl-9"
                    disabled={!selectedBsuId}
                  />
                  {jenisSearch && (
                    <button
                      onClick={() => setJenisSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 rounded-md border p-1 w-fit">
                  <Button
                    type="button"
                    variant={viewMode === "kartu" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("kartu")}
                    aria-label="Tampilan kartu"
                  >
                    <LayoutGrid className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant={viewMode === "tabel" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("tabel")}
                    aria-label="Tampilan tabel"
                  >
                    <List className="size-4" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedBsuId
                  ? `${priceByJenis.size} dari ${jsOptions.length} jenis sampah sudah berharga di ${selectedBsu?.nama ?? "BSU ini"}.`
                  : "Pilih BSU terlebih dahulu untuk memuat harga nasabah."}
              </p>
            </CardContent>
          </Card>

          {!selectedBsuId ? (
            <div className="rounded-lg border p-12 text-center text-sm text-muted-foreground">
              Pilih BSU untuk melihat daftar jenis sampah dan harga nasabah.
            </div>
          ) : jsLoading || priceLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-28 w-full rounded-lg" />
              ))}
            </div>
          ) : jenisCards.length === 0 ? (
            <div className="rounded-lg border p-12 text-center text-sm text-muted-foreground">
              {jenisSearch
                ? "Jenis sampah tidak ditemukan."
                : "Belum ada jenis sampah terdaftar."}
            </div>
          ) : viewMode === "kartu" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {jenisCards.map((jenis) => {
                const unpriced = jenis.harga === null;
                const inCart = cartIds.has(jenis.id);
                return (
                  <div
                    key={jenis.id}
                    className={`flex flex-col justify-between gap-3 rounded-lg border p-4 transition-colors ${
                      unpriced
                        ? "opacity-55 bg-muted/40"
                        : inCart
                          ? "border-primary/50 bg-accent/40"
                          : ""
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="font-semibold leading-tight">
                        {jenis.nama_sampah}
                      </p>
                      <p className="text-sm font-medium text-primary">
                        {unpriced
                          ? "Belum ada harga"
                          : `${formatRupiah(jenis.harga)}/${jenis.satuan}`}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={inCart ? "secondary" : "outline"}
                      disabled={unpriced}
                      onClick={() => handleAddJenis(jenis)}
                    >
                      <Plus className="size-3.5" />
                      {unpriced
                        ? "Tidak tersedia"
                        : inCart
                          ? "Atur Berat"
                          : "Tambah"}
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Jenis Sampah</TableHead>
                    <TableHead className="text-right">Harga Nasabah</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jenisCards.map((jenis) => {
                    const unpriced = jenis.harga === null;
                    const inCart = cartIds.has(jenis.id);
                    return (
                      <TableRow
                        key={jenis.id}
                        className={unpriced ? "opacity-55" : ""}
                      >
                        <TableCell className="font-medium">
                          {jenis.nama_sampah}
                        </TableCell>
                        <TableCell className="text-right">
                          {unpriced ? (
                            <span className="text-xs text-muted-foreground">
                              Belum ada harga
                            </span>
                          ) : (
                            `${formatRupiah(jenis.harga)}/${jenis.satuan}`
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant={inCart ? "secondary" : "outline"}
                            disabled={unpriced}
                            onClick={() => handleAddJenis(jenis)}
                          >
                            <Plus className="size-3.5" />
                            {inCart ? "Atur Berat" : "Tambah"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-6 self-start">
          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 border-b pb-3">
                <IconScale className="size-5 text-primary" />
                <h2 className="font-semibold">Ringkasan Penimbangan</h2>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">BSU</span>
                  <span className="font-medium text-right">
                    {selectedBsu?.nama ?? "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Warga</span>
                  <span className="font-medium text-right">
                    {selectedWarga?.nama_lengkap ?? "-"}
                  </span>
                </div>
              </div>

              <div className="space-y-3 border-t pt-3">
                {cart.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Pilih jenis sampah untuk mulai menimbang.
                  </p>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.idJenis}
                      className="space-y-2 rounded-md border p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium leading-tight">
                            {item.nama}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatRupiah(item.harga)}/{item.satuan}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatRupiah(item.kg * item.harga)}
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-6 text-destructive"
                            onClick={() => handleRemoveItem(item.idJenis)}
                            aria-label={`Hapus ${item.nama}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-7"
                          disabled={item.kg <= 0}
                          onClick={() => handleStepKg(item.idJenis, -0.5)}
                          aria-label={`Kurangi berat ${item.nama}`}
                        >
                          <Minus className="size-3.5" />
                        </Button>
                        <Input
                          ref={(el) => {
                            kgRefs.current[item.idJenis] = el;
                          }}
                          type="number"
                          min="0.1"
                          step="0.1"
                          className="h-7 w-20 text-center"
                          value={item.kg === 0 ? "" : item.kg}
                          onChange={(e) =>
                            handleChangeKg(item.idJenis, e.target.value)
                          }
                          aria-label={`Berat ${item.nama}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-7"
                          onClick={() => handleStepKg(item.idJenis, 0.5)}
                          aria-label={`Tambah berat ${item.nama}`}
                        >
                          <Plus className="size-3.5" />
                        </Button>
                        <div className="ml-auto flex gap-1">
                          {[0.5, 1, 5].map((preset) => (
                            <Button
                              key={preset}
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() =>
                                handleStepKg(item.idJenis, preset)
                              }
                            >
                              +{preset}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 border-t pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Berat</span>
                  <span className="font-medium">{formatKg(totalBerat)} kg</span>
                </div>
                <div className="flex justify-between text-base">
                  <span className="font-semibold">Total Nilai</span>
                  <span className="font-bold text-primary">
                    {formatRupiah(totalNilai)}
                  </span>
                </div>
                {totalBerat > 0 && (
                  <Badge variant="secondary" className="w-full justify-center">
                    Total {formatKg(totalBerat)} kg sampah dialihkan dari TPA
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={!optionsReady || cart.length === 0 || catat.isPending}
                onClick={handleSubmitPenimbangan}
              >
                {catat.isPending ? "Menyimpan..." : "Simpan Penimbangan"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showWargaDialog} onOpenChange={setShowWargaDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cari Warga</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama, alamat, atau kontak..."
              value={wargaSearch}
              onChange={(e) => setWargaSearch(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {wargaLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
              ))
            ) : wargaError ? (
              <div className="py-6 text-center text-sm text-destructive">
                Gagal memuat daftar warga.
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 block mx-auto"
                  onClick={() => refetchWarga()}
                >
                  Coba Lagi
                </Button>
              </div>
            ) : wargaOptions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Warga tidak ditemukan.
              </p>
            ) : (
              wargaOptions.map((warga) => (
                <button
                  key={warga.id}
                  type="button"
                  onClick={() => handleSelectWarga(warga)}
                  className="flex w-full items-center justify-between gap-2 rounded-md border p-3 text-left hover:bg-accent"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">
                      {warga.nama_lengkap ?? "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {warga.kontak ?? "Tanpa kontak"}
                      {warga.alamat ? ` · ${warga.alamat}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">
                    {formatRupiah(Number(warga.saldo))}
                  </span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!receipt} onOpenChange={(open) => !open && setReceipt(null)}>
        <DialogContent className="max-w-sm">
          <div id="struk-penimbangan" className="space-y-3">
            <DialogHeader>
              <DialogTitle>Bukti Setor Berhasil</DialogTitle>
            </DialogHeader>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">No. Transaksi</span>
                <span className="font-mono font-medium">
                  {receipt?.result.penimbangan.id}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Tanggal</span>
                <span>
                  {receipt
                    ? formatTanggal(receipt.result.penimbangan.tanggal)
                    : "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">BSU</span>
                <span className="font-medium text-right">
                  {receipt?.bsuNama}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Warga</span>
                <span className="font-medium text-right">
                  {receipt?.warga.nama_lengkap ?? "-"}
                </span>
              </div>
            </div>
            <div className="space-y-1.5 border-y border-dashed py-3 text-xs">
              {receipt?.items.map((item) => (
                <div key={item.idJenis} className="space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium">{item.nama}</span>
                    <span>{formatRupiah(item.kg * item.harga)}</span>
                  </div>
                  <p className="text-muted-foreground">
                    {formatKg(item.kg)} {item.satuan} ×{" "}
                    {formatRupiah(item.harga)}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Berat</span>
                <span>{receipt ? formatKg(receipt.totalBerat) : 0} kg</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Total Nilai</span>
                <span>{formatRupiah(receipt?.totalNilai)}</span>
              </div>
            </div>
          </div>
          <DialogFooter className="print:hidden">
            {waUrl ? (
              <Button asChild variant="outline">
                <a href={waUrl} target="_blank" rel="noopener noreferrer">
                  <IconBrandWhatsapp className="size-4" />
                  Kirim WhatsApp
                </a>
              </Button>
            ) : (
              <Button variant="outline" disabled>
                <IconBrandWhatsapp className="size-4" />
                Tanpa Kontak
              </Button>
            )}
            <Button variant="outline" onClick={handlePrintStruk}>
              <IconPrinter className="size-4" />
              Cetak Struk
            </Button>
            <Button onClick={handleTransaksiBaru}>Transaksi Baru</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRiwayat} onOpenChange={setShowRiwayat}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Riwayat Penimbangan Sesi Ini</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            Riwayat hanya disimpan selama halaman ini terbuka.
          </p>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {riwayat.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Belum ada transaksi pada sesi ini.
              </p>
            ) : (
              riwayat.map((item) => (
                <button
                  key={item.result.penimbangan.id}
                  type="button"
                  onClick={() => {
                    setReceipt(item);
                    setShowRiwayat(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-md border p-3 text-left hover:bg-accent"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">
                      {item.warga.nama_lengkap ?? "-"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatTanggal(item.result.penimbangan.tanggal)} ·{" "}
                      {formatKg(item.totalBerat)} kg
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium">
                    {formatRupiah(item.totalNilai)}
                  </span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
