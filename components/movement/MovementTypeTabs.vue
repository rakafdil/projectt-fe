<template>
  <div
    class="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1"
    role="tablist"
    aria-label="Jenis Movement Stok"
  >
    <button
      v-for="t in types"
      :key="t.value"
      type="button"
      role="tab"
      :aria-selected="modelValue === t.value"
      class="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition"
      :class="
        modelValue === t.value
          ? activeTabClass(t.value)
          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
      "
      @click="emit('update:modelValue', t.value)"
    >
      <!-- Masuk -->
      <svg
        v-if="t.value === 'in'"
        class="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M12 3v12" />
        <polyline points="7 10 12 15 17 10" />
        <path d="M5 21h14" />
      </svg>
      <!-- Keluar -->
      <svg
        v-else-if="t.value === 'out'"
        class="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M12 15V3" />
        <polyline points="7 8 12 3 17 8" />
        <path d="M5 21h14" />
      </svg>
      <!-- Transfer -->
      <svg
        v-else-if="t.value === 'transfer'"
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
      <!-- Adjustment -->
      <svg
        v-else
        class="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <line x1="4" y1="21" x2="4" y2="14" />
        <line x1="4" y1="10" x2="4" y2="3" />
        <line x1="12" y1="21" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12" y2="3" />
        <line x1="20" y1="21" x2="20" y2="16" />
        <line x1="20" y1="12" x2="20" y2="3" />
        <line x1="1" y1="14" x2="7" y2="14" />
        <line x1="9" y1="8" x2="15" y2="8" />
        <line x1="17" y1="16" x2="23" y2="16" />
      </svg>
      <span>{{ t.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
export type MoveType = "in" | "out" | "transfer" | "adjust";

defineProps<{
  modelValue: MoveType;
  types: Array<{ value: MoveType; label: string }>;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: MoveType];
}>();

const ACTIVE_CLASS_MAP: Record<MoveType, string> = {
  in: "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200",
  out: "bg-white text-rose-700 shadow-sm ring-1 ring-rose-200",
  transfer: "bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-200",
  adjust: "bg-white text-amber-700 shadow-sm ring-1 ring-amber-200",
};

function activeTabClass(type: MoveType): string {
  return ACTIVE_CLASS_MAP[type];
}
</script>
