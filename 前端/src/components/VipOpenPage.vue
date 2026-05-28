<script setup>
defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'open-vip'])
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="subpage-overlay">
      <div class="subpage">
        <header class="subpage__header">
          <button class="subpage__back" type="button" @click="emit('close')">← 返回</button>
          <h1>会员开通</h1>
        </header>
        <div class="subpage__body">
          <div class="vip-hero">
            <span class="vip-hero__icon">👑</span>
            <h2>雷霆会员 · 月卡</h2>
            <p class="vip-hero__price">¥15 <small>/ 月</small></p>
          </div>
          <ul class="vip-benefits">
            <li>✓ 全场免配送费</li>
            <li>✓ 会员专属折扣</li>
            <li>✓ 优先闪电配送</li>
            <li>✓ 生日专属礼包</li>
          </ul>
          <button class="subpage__cta" type="button" @click="emit('open-vip')">
            立即开通会员
          </button>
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
  max-width: 480px;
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
  border: 1px solid rgba(255, 213, 79, 0.3);
  background: transparent;
  color: #ffd54f;
  font-size: 14px;
}

.subpage__header h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.subpage__body {
  padding: 32px 24px;
}

.vip-hero {
  text-align: center;
  padding: 32px 20px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(245, 166, 35, 0.2), rgba(255, 152, 0, 0.08));
  border: 1px solid rgba(245, 166, 35, 0.3);
  margin-bottom: 24px;
}

.vip-hero__icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
}

.vip-hero h2 {
  margin: 0 0 8px;
  font-size: 22px;
}

.vip-hero__price {
  margin: 0;
  font-size: 36px;
  font-weight: 900;
  color: #ffd54f;
}

.vip-hero__price small {
  font-size: 16px;
  font-weight: 500;
  color: #aaa;
}

.vip-benefits {
  list-style: none;
  margin: 0 0 32px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vip-benefits li {
  padding: 14px 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 15px;
}

.subpage__cta {
  width: 100%;
  padding: 16px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe082, #ff9800);
  color: #1a1200;
  font-size: 16px;
  font-weight: 700;
}
</style>
