<script setup>
import { computed } from 'vue'
import { isFlashSaleActive } from '../services/promoApi.js'

defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const flashActive = computed(() => isFlashSaleActive())

const items = [
  { name: '宫保鸡丁套餐', price: 19.9, orig: 38, emoji: '🍱' },
  { name: '麻婆豆腐饭', price: 15.9, orig: 28, emoji: '🍚' },
  { name: '酸菜鱼单人份', price: 29.9, orig: 52, emoji: '🐟' },
  { name: '小笼包（8只）', price: 12.9, orig: 22, emoji: '🥟' },
  { name: '杨枝甘露', price: 9.9, orig: 18, emoji: '🥤' },
  { name: '北京烤鸭半套', price: 49.9, orig: 88, emoji: '🦆' },
]
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="subpage-overlay">
      <div class="subpage">
        <header class="subpage__header">
          <button class="subpage__back" type="button" @click="emit('close')">← 返回</button>
          <h1>午间闪购专场</h1>
        </header>
        <div class="subpage__body">
          <div class="flash-banner" :class="{ 'flash-banner--active': flashActive }">
            <span v-if="flashActive">🔥 闪购进行中 · 11:00-14:00</span>
            <span v-else>⏰ 闪购未开始 · 11:00-14:00 准时开启</span>
          </div>

          <div class="flash-grid">
            <article v-for="(item, i) in items" :key="i" class="flash-item">
              <span class="flash-item__emoji">{{ item.emoji }}</span>
              <div class="flash-item__info">
                <h3>{{ item.name }}</h3>
                <div class="flash-item__price">
                  <strong>¥{{ item.price }}</strong>
                  <span>¥{{ item.orig }}</span>
                </div>
              </div>
              <button class="flash-item__btn" type="button" :disabled="!flashActive">
                {{ flashActive ? '抢购' : '未开始' }}
              </button>
            </article>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.subpage-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: #0a0e17;
  overflow-y: auto;
}

.subpage {
  max-width: 640px;
  margin: 0 auto;
  min-height: 100vh;
  color: #f0f4ff;
}

.subpage__header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 20px 0;
}

.subpage__back {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(45, 156, 219, 0.4);
  background: transparent;
  color: #2d9cdb;
  font-size: 14px;
}

.subpage__header h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.subpage__body {
  padding: 24px 20px 40px;
}

.flash-banner {
  padding: 14px 18px;
  border-radius: 12px;
  margin-bottom: 20px;
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  background: rgba(45, 156, 219, 0.12);
  border: 1px solid rgba(45, 156, 219, 0.25);
  color: #7a8499;
}

.flash-banner--active {
  background: rgba(16, 185, 129, 0.15);
  border-color: rgba(16, 185, 129, 0.35);
  color: #34d399;
}

.flash-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.flash-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(45, 156, 219, 0.15);
}

.flash-item__emoji {
  font-size: 36px;
  flex-shrink: 0;
}

.flash-item__info {
  flex: 1;
  min-width: 0;
}

.flash-item__info h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
}

.flash-item__price strong {
  color: #2d9cdb;
  font-size: 18px;
}

.flash-item__price span {
  margin-left: 6px;
  font-size: 12px;
  color: #666;
  text-decoration: line-through;
}

.flash-item__btn {
  padding: 8px 14px;
  border-radius: 999px;
  border: none;
  background: #2d9cdb;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
}

.flash-item__btn:disabled {
  background: #444;
  color: #888;
  cursor: not-allowed;
}
</style>
