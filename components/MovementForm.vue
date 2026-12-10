<template>
  <div class="flex flex-col gap-4">
    <!-- Header -->
    <div class="flex flex-col gap-1">
      <div class="flex flex-wrap items-center gap-2.5">
        <h2 class="text-base font-bold text-slate-900">Catat Movement Stok</h2>
        <span
          class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
          :class="modeBadgeClass"
        >
          {{ currentTypeMeta.label }}
        </span>
      </div>
      <p class="text-xs text-slate-500">
        Hanya gudang dalam scope akses Anda yang dapat dipilih.
      </p>
    </div>

    <!-- Segmented Tabs -->
    <div>
      <MovementTypeTabs
        :model-value="type"
        :types="availableTypes"
        @update:model-value="selectType"
      />
    </div>

    <!-- Form -->
    <form class="flex flex-col" @submit.prevent="submit">
      <div
        class="grid grid-cols-1 gap-3 md:grid-cols-2"
        :class="
          type === 'transfer'
            ? 'xl:grid-cols-[minmax(220px,1.4fr)_minmax(180px,1fr)_auto_minmax(180px,1fr)_120px_minmax(160px,1fr)_auto]'
            : 'xl:grid-cols-[minmax(240px,1.4fr)_minmax(200px,1fr)_130px_minmax(180px,1fr)_auto]'
        "
      >
        <!-- Produk -->
        <SearchableSelect
          v-model="form.product_id"
          label="Produk"
          required
          :options="productOptions"
          :empty-value="0"
          placeholder="Pilih produk (cari SKU / nama)..."
          search-placeholder="Cari SKU atau nama produk..."
          empty-text="Produk tidak ditemukan."
          clear-label="Hapus pilihan produk"
        />

        <!-- Non-Transfer: Gudang Tunggal -->
        <SearchableSelect
          v-if="type !== 'transfer'"
          v-model="form.warehouse_id"
          label="Gudang"
          required
          :options="warehouseOptions"
          :empty-value="0"
          placeholder="Pilih gudang (kode / nama)..."
          search-placeholder="Cari kode atau nama gudang..."
          empty-text="Gudang tidak ditemukan."
          clear-label="Hapus pilihan gudang"
        />

        <!-- Transfer: Gudang Asal + Swap + Gudang Tujuan -->
        <template v-else>
          <SearchableSelect
            v-model="form.from_warehouse_id"
            label="Gudang Asal"
            required
            :options="warehouseOptions"
            :empty-value="0"
            placeholder="Pilih gudang asal..."
            search-placeholder="Cari gudang asal..."
            empty-text="Gudang tidak ditemukan."
            clear-label="Hapus pilihan gudang asal"
          />

          <div class="flex flex-col justify-end">
            <button
              type="button"
              class="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 xl:w-10"
              title="Tukar gudang asal & tujuan"
              aria-label="Tukar gudang asal dan tujuan"
              @click="swapWarehouses"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 0 1-4 4H3" />
              </svg>
            </button>
          </div>

          <SearchableSelect
            v-model="form.to_warehouse_id"
            label="Gudang Tujuan"
            required
            :options="warehouseOptions"
            :empty-value="0"
            placeholder="Pilih gudang tujuan..."
            search-placeholder="Cari gudang tujuan..."
            empty-text="Gudang tidak ditemukan."
            clear-label="Hapus pilihan gudang tujuan"
          />
        </template>

        <!-- Kuantitas / Delta -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-semibold text-slate-700" for="mf-qty-input">
            {{ type === "adjust" ? "Delta (+/-)" : "Kuantitas" }}
            <span class="text-rose-600">*</span>
          </label>
          <input
            id="mf-qty-input"
            v-model.number="form.quantity"
            class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            type="number"
            :min="type === 'adjust' ? undefined : 1"
            :step="1"
            required
            :placeholder="type === 'adjust' ? '+5 atau -3' : 'Contoh: 5'"
          />
        </div>

        <!-- Catatan -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-semibold text-slate-700" for="mf-note-input">
            Catatan
            <span v-if="type === 'adjust'" class="text-rose-600">* (wajib)</span>
            <span v-else class="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            id="mf-note-input"
            v-model="form.note"
            class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            type="text"
            maxlength="500"
            :required="type === 'adjust'"
            :placeholder="
              type === 'adjust'
                ? 'Wajib isi alasan penyesuaian stok...'
                : 'Nomor PO, SJ, atau referensi...'
            "
          />
        </div>

        <!-- Submit -->
        <div class="flex flex-col justify-end">
          <button
            class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60"
            :class="submitBtnClass"
            type="submit"
            :disabled="submitting"
          >
            <svg
              v-if="submitting"
              class="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            </svg>
            <span>{{ submitting ? "Menyimpan..." : "Simpan Movement" }}</span>
          </button>
        </div>
      </div>

      <!-- Stock Preview & Contextual Hints -->
      <MovementStockPreview
        :stock-preview="stockPreview"
        :type="type"
        :is-same-transfer-warehouse="isSameTransferWarehouse"
      />
    </form>

    <!-- Alerts -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="localError"
        class="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        role="alert"
      >
        <span>{{ localError }}</span>
        <button
          type="button"
          class="rounded-md px-1.5 text-lg leading-none text-rose-500 transition hover:bg-rose-100 hover:text-rose-800"
          aria-label="Tutup pesan"
          @click="localError = ''"
        >
          &times;
        </button>
      </div>
    </Transition>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="success"
        class="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
        role="status"
      >
        <span>{{ success }}</span>
        <button
          type="button"
          class="rounded-md px-1.5 text-lg leading-none text-emerald-600 transition hover:bg-emerald-100 hover:text-emerald-900"
          aria-label="Tutup pesan"
          @click="success = ''"
        >
          &times;
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import type { Product, Warehouse } from "~/types/api";
import { getApiErrorMessage } from "~/utils/apiError";
import MovementTypeTabs, { type MoveType } from "./movement/MovementTypeTabs.vue";
import MovementStockPreview, { type StockPreviewData } from "./movement/MovementStockPreview.vue";

const props = defineProps<{
  products: Product[];
  warehouses: Warehouse[];
  canTransfer: boolean;
  canAdjust: boolean;
}>();

const emit = defineEmits<{
  submitted: [affectedWarehouseIds: number[]];
}>();

const { apiFetch } = useApi();

const type = ref<MoveType>("in");
const submitting = ref(false);
const localError = ref("");
const success = ref("");

const form = reactive({
  product_id: 0,
  warehouse_id: 0,
  from_warehouse_id: 0,
  to_warehouse_id: 0,
  quantity: 1,
  note: "",
});

const availableTypes = computed(() => {
  const base: Array<{ value: MoveType; label: string }> = [
    { value: "in", label: "Barang Masuk" },
    { value: "out", label: "Barang Keluar" },
  ];
  if (props.canTransfer) base.push({ value: "transfer", label: "Transfer" });
  if (props.canAdjust) base.push({ value: "adjust", label: "Adjustment" });
  return base;
});

const currentTypeMeta = computed(() => {
  return (
    availableTypes.value.find((t) => t.value === type.value) ?? {
      value: "in" as MoveType,
      label: "Barang Masuk",
    }
  );
});

const MODE_BADGE_MAP: Record<MoveType, string> = {
  in: "bg-emerald-100 text-emerald-800",
  out: "bg-rose-100 text-rose-800",
  transfer: "bg-indigo-100 text-indigo-800",
  adjust: "bg-amber-100 text-amber-800",
};

const SUBMIT_BTN_MAP: Record<MoveType, string> = {
  in: "bg-emerald-600 hover:bg-emerald-700",
  out: "bg-rose-600 hover:bg-rose-700",
  transfer: "bg-indigo-600 hover:bg-indigo-700",
  adjust: "bg-amber-600 hover:bg-amber-700",
};

const modeBadgeClass = computed(() => MODE_BADGE_MAP[type.value]);
const submitBtnClass = computed(() => SUBMIT_BTN_MAP[type.value]);

const productOptions = computed(() =>
  props.products.map((p) => ({
    id: p.id,
    label: p.name,
    badge: p.sku,
  })),
);

const warehouseOptions = computed(() =>
  props.warehouses.map((w) => ({
    id: w.id,
    label: w.name,
    badge: w.code,
  })),
);

function selectType(nextType: MoveType) {
  if (type.value === nextType) return;
  type.value = nextType;
  localError.value = "";
  success.value = "";
  if (
    nextType !== "adjust" &&
    (!Number.isInteger(form.quantity) || form.quantity < 1)
  ) {
    form.quantity = 1;
  }
}

const selectedProduct = computed(
  () => props.products.find((p) => p.id === form.product_id) ?? null,
);
const selectedWarehouse = computed(
  () => props.warehouses.find((w) => w.id === form.warehouse_id) ?? null,
);
const selectedFromWarehouse = computed(
  () => props.warehouses.find((w) => w.id === form.from_warehouse_id) ?? null,
);
const selectedToWarehouse = computed(
  () => props.warehouses.find((w) => w.id === form.to_warehouse_id) ?? null,
);

const isSameTransferWarehouse = computed(() => {
  return (
    type.value === "transfer" &&
    form.from_warehouse_id > 0 &&
    form.from_warehouse_id === form.to_warehouse_id
  );
});

function getProductStock(productId: number, warehouseId: number): number | null {
  const prod = props.products.find((p) => p.id === productId);
  if (!prod || !Array.isArray(prod.stocks)) return null;
  const found = prod.stocks.find((s) => s.warehouse_id === warehouseId);
  return found ? found.quantity : 0;
}

const stockPreview = computed<StockPreviewData | null>(() => {
  if (!selectedProduct.value || !Number.isFinite(form.quantity)) return null;
  const qty = Math.trunc(form.quantity);

  if (type.value === "transfer") {
    if (
      !selectedFromWarehouse.value ||
      !selectedToWarehouse.value ||
      isSameTransferWarehouse.value
    ) {
      return null;
    }
    const fromCurrent =
      getProductStock(selectedProduct.value.id, selectedFromWarehouse.value.id) ?? 0;
    const toCurrent =
      getProductStock(selectedProduct.value.id, selectedToWarehouse.value.id) ?? 0;
    return {
      mode: "transfer",
      fromCode: selectedFromWarehouse.value.code,
      fromCurrent,
      fromProjected: fromCurrent - qty,
      toCode: selectedToWarehouse.value.code,
      toCurrent,
      toProjected: toCurrent + qty,
    };
  }

  if (!selectedWarehouse.value) return null;
  const current =
    getProductStock(selectedProduct.value.id, selectedWarehouse.value.id) ?? 0;
  let projected = current;
  if (type.value === "in") projected = current + qty;
  else if (type.value === "out") projected = current - qty;
  else if (type.value === "adjust") projected = current + qty;

  return {
    mode: "single",
    warehouseCode: selectedWarehouse.value.code,
    current,
    projected,
  };
});

function swapWarehouses() {
  const temp = form.from_warehouse_id;
  form.from_warehouse_id = form.to_warehouse_id;
  form.to_warehouse_id = temp;
}

function validate(): string | null {
  if (!form.product_id) return "Pilih produk terlebih dahulu.";
  if (type.value === "transfer") {
    if (!form.from_warehouse_id || !form.to_warehouse_id)
      return "Pilih gudang asal dan gudang tujuan.";
    if (form.from_warehouse_id === form.to_warehouse_id)
      return "Gudang asal dan tujuan tidak boleh sama.";
  } else {
    if (!form.warehouse_id) return "Pilih gudang terlebih dahulu.";
  }
  if (type.value === "adjust") {
    if (!Number.isInteger(form.quantity) || form.quantity === 0)
      return "Delta adjustment tidak boleh 0.";
    if (!form.note.trim()) return "Catatan wajib diisi untuk adjustment.";
  } else {
    if (!Number.isInteger(form.quantity) || form.quantity < 1)
      return "Kuantitas harus bilangan bulat >= 1.";
  }
  return null;
}

async function submit() {
  localError.value = "";
  success.value = "";

  const errMsg = validate();
  if (errMsg) {
    localError.value = errMsg;
    return;
  }

  submitting.value = true;
  try {
    if (type.value === "in" || type.value === "out") {
      await apiFetch(`/api/movements/${type.value}`, {
        method: "POST",
        body: {
          product_id: form.product_id,
          warehouse_id: form.warehouse_id,
          quantity: form.quantity,
          note: form.note.trim() || null,
        },
      });
      emit("submitted", [form.warehouse_id]);
      success.value = `Movement ${type.value === "in" ? "Barang Masuk" : "Barang Keluar"} berhasil dicatat.`;
    } else if (type.value === "transfer") {
      await apiFetch("/api/movements/transfer", {
        method: "POST",
        body: {
          product_id: form.product_id,
          from_warehouse_id: form.from_warehouse_id,
          to_warehouse_id: form.to_warehouse_id,
          quantity: form.quantity,
          note: form.note.trim() || null,
        },
      });
      emit("submitted", [form.from_warehouse_id, form.to_warehouse_id]);
      success.value = "Transfer antar gudang berhasil dicatat.";
    } else {
      await apiFetch("/api/movements/adjust", {
        method: "POST",
        body: {
          product_id: form.product_id,
          warehouse_id: form.warehouse_id,
          quantity: form.quantity,
          note: form.note.trim(),
        },
      });
      emit("submitted", [form.warehouse_id]);
      success.value = "Adjustment stok berhasil dicatat.";
    }

    form.quantity = 1;
    form.note = "";
  } catch (err) {
    localError.value = getApiErrorMessage(err, "Gagal menyimpan movement.");
  } finally {
    submitting.value = false;
  }
}
</script>
