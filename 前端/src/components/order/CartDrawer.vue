<script setup>
import { computed } from 'vue'
import { cartItems, cartTotal, changeQty, clearCart } from '../../services/cartStore.js'

defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'checkout'])

const groupedItems = computed(() => {
  const map = new Map()
  for (const item of cartItems.value) {
    if (!map.has(item.shopId)) {
      map.set(item.shopId, { shopName: item.shopName, items: [] })
    }
    map.get(item.shopId).items.push(item)
  }
  return [...map.values()]
})

function handleCheckout() {
  if (cartItems.value.length === 0) return
  emit('checkout')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="cart-overlay" @click.self="emit('close')">
      <div class="cart-drawer">
        <header class="cart-drawer__head">
          <h3>购物车</h3>
          <button type="button" @click="clearCart">清空</button>
          <button type="button" class="cart-drawer__close" @click="emit('close')">×</button>
        </header>

        <div v-if="cartItems.length" class="cart-drawer__body">
          <section v-for="(group, gi) in groupedItems" :key="gi" class="cart-group">
            <h4>{{ group.shopName }}</h4>
            <div v-for="item in group.items" :key="item.itemId" class="cart-row">
              <span>{{ item.emoji }}</span>
              <div class="cart-row__info">
                <strong>{{ item.name }}</strong>
                <span>¥{{ item.price }}</span>
              </div>
              <div class="cart-row__qty">
                <button type="button" @click="changeQty(item.shopId, item.itemId, -1)">−</button>
                <span>{{ item.qty }}</span>
                <button type="button" @click="changeQty(item.shopId, item.itemId, 1)">+</button>
              </div>
            </div>
          </section>
        </div>
        <div v-else class="cart-drawer__empty">购物车是空的，快去点餐吧</div>

        <footer v-if="cartItems.length" class="cart-drawer__foot">
          <div>
            <strong>合计 ¥{{ cartTotal.toFixed(2) }}</strong>
          </div>
          <button type="button" class="cart-drawer__checkout" @click="handleCheckout">
            去结算
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cart-overlay {
  position: fixed;
  inset: 0;
  z-index: 1700;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.cart-drawer {
  width: 100%;
  max-width: 480px;
  max-height: 70vh;
  background: #fff;
  border-radius: 20px 20px 0 0;
  display: flex;
  flex-direction: column;
}

.cart-drawer__head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.cart-drawer__head h3 {
  flex: 1;
  margin: 0;
  font-size: 17px;
}

.cart-drawer__head button {
  border: none;
  background: none;
  font-size: 13px;
  color: #888;
  cursor: pointer;
}

.cart-drawer__close {
  font-size: 22px !important;
}

.cart-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 12px 20px;
}

.cart-group h4 {
  margin: 0 0 10px;
  font-size: 14px;
  color: #666;
}

.cart-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f5f5f5;
}

.cart-row__info {
  flex: 1;
}

.cart-row__info strong {
  display: block;
  font-size: 14px;
}

.cart-row__info span {
  font-size: 13px;
  color: #ff6633;
}

.cart-row__qty {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cart-row__qty button {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid #ddd;
  background: #fff;
  cursor: pointer;
}

.cart-drawer__empty {
  padding: 40px;
  text-align: center;
  color: #999;
}

.cart-drawer__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;
}

.cart-drawer__foot strong {
  font-size: 18px;
  color: #ff6633;
}

.cart-drawer__checkout {
  padding: 12px 28px;
  border: none;
  border-radius: 24px;
  background: #ffc300;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
</style>
