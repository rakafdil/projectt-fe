<template>
  <div
    v-if="stockPreview || type === 'adjust' || isSameTransferWarehouse"
    class="mt-3 flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
  >
    <div v-if="isSameTransferWarehouse" class="font-medium text-amber-700">
      Gudang asal dan gudang tujuan tidak boleh sama.
    </div>

    <div v-else-if="stockPreview" class="flex flex-wrap items-center gap-2">
      <span class="font-semibold text-slate-500">Simulasi Stok:</span>
      <template v-if="stockPreview.mode === 'single'">
        <span>
          <strong class="text-slate-900">{{ stockPreview.warehouseCode }}</strong>:
          {{ stockPreview.current }} &rarr;
          <strong
            :class="
              stockPreview.projected < 0 ? 'text-rose-600' : 'text-slate-900'
            "
          >
            {{ stockPreview.projected }}
          </strong>
          unit
        </span>
      </template>
      <template v-else>
        <span>
          <strong class="text-slate-900">{{ stockPreview.fromCode }}</strong>:
          {{ stockPreview.fromCurrent }} &rarr;
          <strong
            :class="
              stockPreview.fromProjected < 0 ? 'text-rose-600' : 'text-slate-900'
            "
          >
            {{ stockPreview.fromProjected }}
          </strong>
        </span>
        <span class="text-slate-400">&bull;</span>
        <span>
          <strong class="text-slate-900">{{ stockPreview.toCode }}</strong>:
          {{ stockPreview.toCurrent }} &rarr;
          <strong class="text-slate-900">{{ stockPreview.toProjected }}</strong>
        </span>
      </template>
    </div>

    <div v-if="type === 'adjust'" class="text-slate-500">
      Gunakan angka positif (mis.
      <code class="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] text-slate-800">5</code>)
      untuk menambah stok, atau negatif (mis.
      <code class="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] text-slate-800">-3</code>)
      untuk mengurangi.
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MoveType } from "./MovementTypeTabs.vue";

export type StockPreviewData =
  | {
      mode: "single";
      warehouseCode: string;
      current: number;
      projected: number;
    }
  | {
      mode: "transfer";
      fromCode: string;
      fromCurrent: number;
      fromProjected: number;
      toCode: string;
      toCurrent: number;
      toProjected: number;
    };

defineProps<{
  stockPreview: StockPreviewData | null;
  type: MoveType;
  isSameTransferWarehouse: boolean;
}>();
</script>
