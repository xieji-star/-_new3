<script setup>
import { ref } from 'vue'
import { ADDRESS_PRESETS } from '../../data/orderData.js'

defineProps({
  show: { type: Boolean, default: false },
  currentAddress: { type: Object, default: null },
})

const emit = defineEmits(['close', 'select'])

const customAddress = ref('')

function selectAddress(addr) {
  emit('select', addr)
  emit('close')
}

function useCustomAddress() {
  const text = customAddress.value.trim()
  if (!text) return
  emit('select', {
    id: 'custom',
    label: text,
    detail: '',
    tag: '自定义',
  })
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="addr-overlay" @click.self="emit('close')">
      <div class="addr-modal">
        <header class="addr-modal__head">
          <h3>选择收货地址</h3>
          <button type="button" aria-label="关闭" @click="emit('close')">×</button>
        </header>

        <ul class="addr-list">
          <li
            v-for="addr in ADDRESS_PRESETS"
            :key="addr.id"
            class="addr-item"
            :class="{ 'addr-item--active': currentAddress?.id === addr.id }"
            @click="selectAddress(addr)"
          >
            <span class="addr-item__tag">{{ addr.tag }}</span>
            <div class="addr-item__body">
              <strong>{{ addr.label }}</strong>
              <span>{{ addr.detail }}</span>
            </div>
            <span v-if="currentAddress?.id === addr.id" class="addr-item__check">✓</span>
          </li>
        </ul>

        <div class="addr-custom">
          <input
            v-model="customAddress"
            type="text"
            placeholder="输入新地址，如：XX小区 X号楼"
          />
          <button type="button" @click="useCustomAddress">使用此地址</button>
        </div>

        <button type="button" class="addr-locate">
          📍 定位当前位置（演示）
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.addr-overlay {
  position: fixed;
  inset: 0;
  z-index: 1600;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
}

.addr-modal {
  width: 100%;
  max-width: 480px;
  max-height: 80vh;
  padding: 20px 20px 28px;
  border-radius: 20px 20px 0 0;
  background: #fff;
  overflow-y: auto;
}

.addr-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.addr-modal__head h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.addr-modal__head button {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: #f3f4f6;
  font-size: 20px;
  cursor: pointer;
}

.addr-list {
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.addr-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  border: 1.5px solid #eee;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.addr-item:hover,
.addr-item--active {
  border-color: #ffc300;
  background: #fffbeb;
}

.addr-item__tag {
  flex-shrink: 0;
  padding: 4px 8px;
  border-radius: 6px;
  background: #ffc300;
  font-size: 11px;
  font-weight: 700;
  color: #333;
}

.addr-item__body {
  flex: 1;
  min-width: 0;
}

.addr-item__body strong {
  display: block;
  font-size: 14px;
  color: #222;
  margin-bottom: 2px;
}

.addr-item__body span {
  font-size: 12px;
  color: #888;
}

.addr-item__check {
  color: #ffc300;
  font-weight: 700;
  font-size: 18px;
}

.addr-custom {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.addr-custom input {
  flex: 1;
  padding: 12px;
  border-radius: 10px;
  border: 1.5px solid #eee;
  font-size: 14px;
}

.addr-custom button {
  padding: 0 16px;
  border: none;
  border-radius: 10px;
  background: #ffc300;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.addr-locate {
  width: 100%;
  padding: 12px;
  border: 1.5px dashed #ddd;
  border-radius: 10px;
  background: #fafafa;
  font-size: 14px;
  color: #666;
  cursor: pointer;
}
</style>
