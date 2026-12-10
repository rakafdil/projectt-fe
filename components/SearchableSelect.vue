<template>
  <div ref="containerRef" class="relative flex flex-col gap-1.5">
    <label v-if="label" :id="labelId" class="text-xs font-semibold text-slate-700">
      {{ label }}
      <span v-if="required" class="text-rose-600">*</span>
    </label>

    <div class="relative">
      <button
        type="button"
        class="flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        :class="
          isOpen
            ? 'border-indigo-500 ring-2 ring-indigo-500/20'
            : hasValue
              ? 'border-slate-300 text-slate-900'
              : 'border-slate-300 text-slate-500 hover:border-slate-400'
        "
        :aria-labelledby="label ? labelId : ariaLabelledby"
        aria-haspopup="listbox"
        :aria-expanded="isOpen"
        @click="toggle"
        @keydown="onTriggerKeydown"
      >
        <span class="flex min-w-0 flex-1 items-center gap-2">
          <template v-if="selectedOption">
            <span
              v-if="selectedOption.badge"
              class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700"
            >
              {{ selectedOption.badge }}
            </span>
            <span class="truncate text-slate-900">{{ selectedOption.label }}</span>
          </template>
          <template v-else-if="allOptionLabel && modelValue === null">
            <span class="truncate text-slate-700">{{ allOptionLabel }}</span>
          </template>
          <template v-else>
            <span class="truncate">{{ placeholder }}</span>
          </template>
        </span>

        <span class="flex shrink-0 items-center gap-1 text-slate-400">
          <span
            v-if="clearable && hasValue"
            role="button"
            tabindex="-1"
            class="flex h-5 w-5 items-center justify-center rounded-full text-base leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            :aria-label="clearLabel"
            :title="clearLabel"
            @click.stop="clearValue"
          >
            &times;
          </span>
          <svg
            class="h-4 w-4 transition-transform duration-150"
            :class="{ 'rotate-180 text-indigo-600': isOpen }"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      <Transition
        enter-active-class="transition duration-100 ease-out"
        enter-from-class="opacity-0 -translate-y-1"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-75 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-1"
      >
        <div
          v-if="isOpen"
          class="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5"
        >
          <div class="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
            <svg
              class="h-4 w-4 shrink-0 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref="searchInputRef"
              v-model="query"
              type="text"
              class="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              :placeholder="searchPlaceholder"
              @keydown="onMenuKeydown"
            />
          </div>

          <ul
            ref="listRef"
            class="max-h-60 overflow-y-auto py-1"
            role="listbox"
          >
            <li
              v-if="allOptionLabel"
              role="option"
              :aria-selected="modelValue === null"
              data-option-item
              class="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors"
              :class="[
                highlightedIndex === 0 ? 'bg-indigo-50 text-indigo-950' : 'text-slate-700',
                modelValue === null ? 'font-semibold text-indigo-700' : '',
              ]"
              @mouseenter="highlightedIndex = 0"
              @click="selectValue(null)"
            >
              <span>{{ allOptionLabel }}</span>
              <svg
                v-if="modelValue === null"
                class="h-4 w-4 shrink-0 text-indigo-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </li>

            <li
              v-for="(opt, idx) in filteredOptions"
              :key="String(opt.id)"
              role="option"
              :aria-selected="modelValue === opt.id"
              data-option-item
              class="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors"
              :class="[
                highlightedIndex === idx + optionOffset ? 'bg-indigo-50 text-indigo-950' : 'text-slate-700',
                modelValue === opt.id ? 'font-semibold text-indigo-700' : '',
              ]"
              @mouseenter="highlightedIndex = idx + optionOffset"
              @click="selectValue(opt.id)"
            >
              <span class="flex min-w-0 flex-1 items-center gap-2">
                <span
                  v-if="opt.badge"
                  class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700"
                >
                  {{ opt.badge }}
                </span>
                <span class="truncate">{{ opt.label }}</span>
                <span v-if="opt.subtitle" class="shrink-0 text-xs text-slate-400">
                  {{ opt.subtitle }}
                </span>
              </span>

              <svg
                v-if="modelValue === opt.id"
                class="h-4 w-4 shrink-0 text-indigo-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </li>

            <li
              v-if="filteredOptions.length === 0"
              class="px-3 py-4 text-center text-xs text-slate-500"
            >
              {{ emptyText }}
            </li>
          </ul>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface SearchSelectOption {
  id: number | string;
  label: string;
  badge?: string;
  subtitle?: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: number | string | null;
    options: SearchSelectOption[];
    label?: string;
    required?: boolean;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    allOptionLabel?: string;
    clearable?: boolean;
    clearLabel?: string;
    emptyValue?: number | null;
    ariaLabelledby?: string;
  }>(),
  {
    label: "",
    required: false,
    placeholder: "Pilih...",
    searchPlaceholder: "Cari...",
    emptyText: "Tidak ada data yang cocok.",
    allOptionLabel: undefined,
    clearable: true,
    clearLabel: "Hapus pilihan",
    emptyValue: null,
    ariaLabelledby: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: number | string | null];
}>();

const labelId = useId();
const containerRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLUListElement | null>(null);

const isOpen = ref(false);
const query = ref("");
const highlightedIndex = ref(0);

const optionOffset = computed(() => (props.allOptionLabel ? 1 : 0));

const hasValue = computed(() => {
  if (props.modelValue === null || props.modelValue === undefined) return false;
  if (typeof props.modelValue === "number") return props.modelValue > 0;
  return props.modelValue !== "";
});

const selectedOption = computed(
  () => props.options.find((opt) => opt.id === props.modelValue) ?? null,
);

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.options;
  return props.options.filter((opt) => {
    const combined = `${opt.badge ?? ""} - ${opt.label} ${opt.subtitle ?? ""}`.toLowerCase();
    return (
      opt.label.toLowerCase().includes(q) ||
      (opt.badge?.toLowerCase().includes(q) ?? false) ||
      combined.includes(q)
    );
  });
});

watch(query, () => {
  highlightedIndex.value = 0;
});

async function toggle() {
  if (isOpen.value) {
    isOpen.value = false;
    return;
  }
  isOpen.value = true;
  query.value = "";
  highlightedIndex.value = 0;
  await nextTick();
  searchInputRef.value?.focus();
}

function selectValue(val: number | string | null) {
  emit("update:modelValue", val);
  isOpen.value = false;
}

function clearValue() {
  emit("update:modelValue", props.emptyValue);
  isOpen.value = false;
}

function onTriggerKeydown(e: KeyboardEvent) {
  if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    void toggle();
  } else if (e.key === "Escape") {
    isOpen.value = false;
  }
}

async function onMenuKeydown(e: KeyboardEvent) {
  const total = filteredOptions.value.length + optionOffset.value;
  if (total === 0) {
    if (e.key === "Escape") isOpen.value = false;
    return;
  }

  if (e.key === "ArrowDown") {
    e.preventDefault();
    highlightedIndex.value = (highlightedIndex.value + 1) % total;
    await scrollHighlightedIntoView();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    highlightedIndex.value = (highlightedIndex.value - 1 + total) % total;
    await scrollHighlightedIntoView();
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (props.allOptionLabel && highlightedIndex.value === 0) {
      selectValue(null);
      return;
    }
    const chosen = filteredOptions.value[highlightedIndex.value - optionOffset.value];
    if (chosen) selectValue(chosen.id);
  } else if (e.key === "Escape") {
    e.preventDefault();
    isOpen.value = false;
  }
}

async function scrollHighlightedIntoView() {
  await nextTick();
  const items = listRef.value?.querySelectorAll<HTMLElement>("[data-option-item]");
  items?.[highlightedIndex.value]?.scrollIntoView({ block: "nearest" });
}

function handleClickOutside(event: MouseEvent) {
  if (!isOpen.value) return;
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("mousedown", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("mousedown", handleClickOutside);
});
</script>
