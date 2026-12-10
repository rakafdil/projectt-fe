<template>
  <div class="movement-form">
    <div class="form-head">
      <h2>Catat Movement Stok</h2>
      <p class="muted">Hanya gudang dalam scope Anda yang bisa dipilih.</p>
    </div>

    <div class="tabs">
      <button
        v-for="t in availableTypes"
        :key="t.value"
        type="button"
        class="tab"
        :class="{ active: type === t.value }"
        @click="type = t.value"
      >
        {{ t.label }}
      </button>
    </div>

    <form class="grid" @submit.prevent="submit">
      <label class="field">
        <span>Produk</span>
        <select v-model.number="form.product_id" required>
          <option :value="0" disabled>Pilih produk</option>
          <option v-for="p in products" :key="p.id" :value="p.id">
            {{ p.sku }} - {{ p.name }}
          </option>
        </select>
      </label>

      <label v-if="type !== 'transfer'" class="field">
        <span>Gudang</span>
        <select v-model.number="form.warehouse_id" required>
          <option :value="0" disabled>Pilih gudang</option>
          <option v-for="w in warehouses" :key="w.id" :value="w.id">
            {{ w.code }} - {{ w.name }}
          </option>
        </select>
      </label>

      <template v-else>
        <label class="field">
          <span>Gudang Asal</span>
          <select v-model.number="form.from_warehouse_id" required>
            <option :value="0" disabled>Pilih gudang asal</option>
            <option v-for="w in warehouses" :key="w.id" :value="w.id">
              {{ w.code }} - {{ w.name }}
            </option>
          </select>
        </label>
        <label class="field">
          <span>Gudang Tujuan</span>
          <select v-model.number="form.to_warehouse_id" required>
            <option :value="0" disabled>Pilih gudang tujuan</option>
            <option v-for="w in warehouses" :key="w.id" :value="w.id">
              {{ w.code }} - {{ w.name }}
            </option>
          </select>
        </label>
      </template>

      <label class="field">
        <span>{{ type === 'adjust' ? 'Delta (+/-)' : 'Kuantitas' }}</span>
        <input
          v-model.number="form.quantity"
          type="number"
          :min="type === 'adjust' ? undefined : 1"
          :step="1"
          required
          placeholder="contoh: 5"
        />
      </label>

      <label class="field note">
        <span>Catatan {{ type === 'adjust' ? '(wajib)' : '(opsional)' }}</span>
        <input v-model="form.note" type="text" maxlength="500" :required="type === 'adjust'" placeholder="alasan / referensi" />
      </label>

      <div class="field submit">
        <span>&nbsp;</span>
        <button class="btn primary" type="submit" :disabled="submitting">
          {{ submitting ? 'Menyimpan...' : 'Simpan Movement' }}
        </button>
      </div>
    </form>

    <p v-if="localError" class="alert error">{{ localError }}</p>
    <p v-if="success" class="alert success">{{ success }}</p>
  </div>
</template>

<script setup lang="ts">
import type { Product, Warehouse } from '~/types/api'
import { getApiErrorMessage } from '~/utils/apiError'

const props = defineProps<{
  products: Product[]
  warehouses: Warehouse[]
  canTransfer: boolean
  canAdjust: boolean
}>()

const emit = defineEmits<{
  submitted: [affectedWarehouseIds: number[]]
}>()

const { apiFetch } = useApi()

type MoveType = 'in' | 'out' | 'transfer' | 'adjust'
const type = ref<MoveType>('in')
const submitting = ref(false)
const localError = ref('')
const success = ref('')

const form = reactive({
  product_id: 0,
  warehouse_id: 0,
  from_warehouse_id: 0,
  to_warehouse_id: 0,
  quantity: 1,
  note: '',
})

const availableTypes = computed(() => {
  const base: Array<{ value: MoveType; label: string }> = [
    { value: 'in', label: 'Barang Masuk' },
    { value: 'out', label: 'Barang Keluar' },
  ]
  if (props.canTransfer) base.push({ value: 'transfer', label: 'Transfer' })
  if (props.canAdjust) base.push({ value: 'adjust', label: 'Adjustment' })
  return base
})

function validate(): string | null {
  if (!form.product_id) return 'Pilih produk.'
  if (type.value === 'transfer') {
    if (!form.from_warehouse_id || !form.to_warehouse_id) return 'Pilih gudang asal dan tujuan.'
    if (form.from_warehouse_id === form.to_warehouse_id) return 'Gudang asal dan tujuan tidak boleh sama.'
  } else {
    if (!form.warehouse_id) return 'Pilih gudang.'
  }
  if (type.value === 'adjust') {
    if (!Number.isInteger(form.quantity) || form.quantity === 0) return 'Delta adjustment tidak boleh 0.'
    if (!form.note.trim()) return 'Catatan wajib diisi untuk adjustment.'
  } else {
    if (!Number.isInteger(form.quantity) || form.quantity < 1) return 'Kuantitas harus bilangan bulat >= 1.'
  }
  return null
}

async function submit() {
  localError.value = ''
  success.value = ''

  const errMsg = validate()
  if (errMsg) {
    localError.value = errMsg
    return
  }

  submitting.value = true
  try {
    if (type.value === 'in' || type.value === 'out') {
      await apiFetch(`/api/movements/${type.value}`, {
        method: 'POST',
        body: {
          product_id: form.product_id,
          warehouse_id: form.warehouse_id,
          quantity: form.quantity,
          note: form.note || null,
        },
      })
      emit('submitted', [form.warehouse_id])
      success.value = `Movement ${type.value} berhasil dicatat.`
    } else if (type.value === 'transfer') {
      await apiFetch('/api/movements/transfer', {
        method: 'POST',
        body: {
          product_id: form.product_id,
          from_warehouse_id: form.from_warehouse_id,
          to_warehouse_id: form.to_warehouse_id,
          quantity: form.quantity,
          note: form.note || null,
        },
      })
      // Transfer mempengaruhi DUA gudang, jadi invalidasi keduanya.
      emit('submitted', [form.from_warehouse_id, form.to_warehouse_id])
      success.value = 'Transfer berhasil dicatat.'
    } else {
      await apiFetch('/api/movements/adjust', {
        method: 'POST',
        body: {
          product_id: form.product_id,
          warehouse_id: form.warehouse_id,
          quantity: form.quantity,
          note: form.note,
        },
      })
      emit('submitted', [form.warehouse_id])
      success.value = 'Adjustment berhasil dicatat.'
    }

    // Reset sebagian field, tapi biarkan pilihan gudang/produk agar input berulang cepat.
    form.quantity = 1
    form.note = ''
  } catch (err) {
    // Jangan kosongkan form saat gagal agar user bisa perbaiki.
    localError.value = getApiErrorMessage(err, 'Gagal menyimpan movement.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.form-head h2 { margin: 0; font-size: 18px; }
.form-head { margin-bottom: 12px; }
.muted { color: #6b7280; font-size: 13px; margin: 4px 0 0; }
.tabs { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.tab { border: 1px solid #d1d5db; background: #fff; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.tab.active { background: #eef2ff; border-color: #6366f1; color: #3730a3; font-weight: 600; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; align-items: end; }
.field { display: grid; gap: 4px; font-size: 14px; }
.note { min-width: 220px; }
.submit { min-width: 160px; }
input, select { border: 1px solid #d1d5db; border-radius: 8px; padding: 9px 10px; font-size: 14px; background: #fff; }
.btn { border: 1px solid #d1d5db; background: #fff; padding: 9px 12px; border-radius: 8px; cursor: pointer; }
.btn.primary { background: #4f46e5; color: #fff; border-color: #4f46e5; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.alert { margin-top: 12px; padding: 10px 12px; border-radius: 8px; font-size: 14px; }
.alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
.alert.success { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; }
</style>
