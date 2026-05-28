<script setup>
import { ref, computed } from 'vue'
import {
  addToCart,
  changeQty,
  getItemQty,
  currentShopCartTotal,
  currentShopCartCount,
  setActiveShop,
} from '../../services/cartStore.js'

const props = defineProps({
  shop: { type: Object, required: true },
})

const emit = defineEmits(['back', 'checkout'])

const activeMenuCat = ref(props.shop.menuCategories[0])

const menuByCategory = computed(() => {
  const groups = {}
  for (const cat of props.shop.menuCategories) {
    groups[cat] = props.shop.menu.filter((m) => m.cat === cat)
  }
  return groups
})

setActiveShop(props.shop.id)

function handleAdd(item) {
  addToCart(props.shop, item)
}

function handleMinus(item) {
  changeQty(props.shop.id, item.id, -1)
}

function handlePlus(item) {
  const qty = getItemQty(props.shop.id, item.id)
  if (qty === 0) {
    addToCart(props.shop, item)
  } else {
    changeQty(props.shop.id, item.id, 1)
  }
}
</script>

<template>
  <div class="shop-detail">
    <header class="shop-detail__header">
      <button type="button" class="shop-detail__back" @click="emit('back')">←</button>
      <div class="shop-detail__banner">
        <span class="shop-detail__emoji">{{ shop.emoji }}</span>
        <div class="shop-detail__info">
          <h2>{{ shop.name }}</h2>
          <p>
            ⭐ {{ shop.rating }} · 月售 {{ shop.monthlySales }}+ · {{ shop.deliveryTime }}分钟
          </p>
          <p class="shop-detail__promo">{{ shop.promo }} · 配送约 ¥{{ shop.deliveryFee }}</p>
        </div>
      </div>
    </header>

    <div class="shop-detail__body">
      <nav class="shop-detail__nav">
        <button
          v-for="cat in shop.menuCategories"
          :key="cat"
          type="button"
          class="shop-detail__nav-item"
          :class="{ 'shop-detail__nav-item--active': activeMenuCat === cat }"
          @click="activeMenuCat = cat"
        >
          {{ cat }}
        </button>
      </nav>

      <div class="shop-detail__menu">
        <section v-for="cat in shop.menuCategories" :key="cat" class="menu-section">
          <h3 class="menu-section__title">{{ cat }}</h3>
          <article v-for="item in menuByCategory[cat]" :key="item.id" class="menu-item">
            <span class="menu-item__emoji">{{ item.emoji }}</span>
            <div class="menu-item__body">
              <h4>{{ item.name }}</h4>
              <p>{{ item.desc }}</p>
              <span class="menu-item__sales">月售 {{ item.sales }}</span>
              <div class="menu-item__price">
                <strong>¥{{ item.price }}</strong>
                <span v-if="item.orig">¥{{ item.orig }}</span>
              </div>
            </div>
            <div class="menu-item__actions">
              <template v-if="getItemQty(shop.id, item.id) > 0">
                <button type="button" class="qty-btn" @click="handleMinus(item)">−</button>
                <span class="qty-num">{{ getItemQty(shop.id, item.id) }}</span>
                <button type="button" class="qty-btn qty-btn--plus" @click="handlePlus(item)">+</button>
              </template>
              <button v-else type="button" class="add-btn" @click="handleAdd(item)">+</button>
            </div>
          </article>
        </section>
      </div>
    </div>

    <footer v-if="currentShopCartCount > 0" class="shop-cart-bar">
      <div class="shop-cart-bar__left">
        <span class="shop-cart-bar__bag">🛍️</span>
        <div>
          <strong>¥{{ currentShopCartTotal.toFixed(2) }}</strong>
          <span>另需配送费 ¥{{ shop.deliveryFee }}</span>
        </div>
      </div>
      <button
        type="button"
        class="shop-cart-bar__checkout"
        :disabled="currentShopCartTotal < shop.minOrder"
        @click="emit('checkout')"
      >
        {{
          currentShopCartTotal < shop.minOrder
            ? `还差 ¥${(shop.minOrder - currentShopCartTotal).toFixed(0)} 起送`
            : '去结算'
        }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.shop-detail {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f5f5f5;
}

.shop-detail__header {
  flex-shrink: 0;
  background: #fff;
  padding-bottom: 12px;
}

.shop-detail__back {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  font-size: 18px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.shop-detail__banner {
  position: relative;
  display: flex;
  gap: 14px;
  padding: 16px 16px 0 56px;
}

.shop-detail__emoji {
  font-size: 48px;
}

.shop-detail__info h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.shop-detail__info p {
  margin: 0;
  font-size: 12px;
  color: #888;
}

.shop-detail__promo {
  margin-top: 4px !important;
  color: #ff6633 !important;
  font-weight: 600;
}

.shop-detail__body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.shop-detail__nav {
  flex-shrink: 0;
  width: 88px;
  overflow-y: auto;
  background: #f8f8f8;
}

.shop-detail__nav-item {
  display: block;
  width: 100%;
  padding: 16px 8px;
  border: none;
  background: transparent;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  text-align: center;
  border-left: 3px solid transparent;
}

.shop-detail__nav-item--active {
  background: #fff;
  color: #222;
  font-weight: 600;
  border-left-color: #ffc300;
}

.shop-detail__menu {
  flex: 1;
  overflow-y: auto;
  background: #fff;
  padding-bottom: 80px;
}

.menu-section__title {
  margin: 0;
  padding: 12px 14px 8px;
  font-size: 13px;
  color: #888;
  background: #fafafa;
  position: sticky;
  top: 0;
}

.menu-item {
  display: flex;
  gap: 10px;
  padding: 14px;
  border-bottom: 1px solid #f0f0f0;
}

.menu-item__emoji {
  font-size: 40px;
  flex-shrink: 0;
}

.menu-item__body {
  flex: 1;
  min-width: 0;
}

.menu-item__body h4 {
  margin: 0 0 4px;
  font-size: 15px;
}

.menu-item__body p {
  margin: 0 0 4px;
  font-size: 12px;
  color: #999;
}

.menu-item__sales {
  font-size: 11px;
  color: #bbb;
}

.menu-item__price strong {
  color: #ff6633;
  font-size: 16px;
}

.menu-item__price span {
  margin-left: 6px;
  font-size: 12px;
  color: #ccc;
  text-decoration: line-through;
}

.menu-item__actions {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}

.add-btn,
.qty-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.add-btn,
.qty-btn--plus {
  background: #ffc300;
  color: #333;
  font-weight: 700;
}

.qty-btn {
  background: #fff;
  border: 1px solid #ddd;
  color: #666;
}

.qty-num {
  min-width: 20px;
  text-align: center;
  font-weight: 600;
}

.shop-cart-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #222;
  color: #fff;
  z-index: 10;
}

.shop-cart-bar__left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.shop-cart-bar__bag {
  font-size: 28px;
}

.shop-cart-bar__left strong {
  display: block;
  font-size: 18px;
  color: #fff;
}

.shop-cart-bar__left span {
  font-size: 11px;
  color: #aaa;
}

.shop-cart-bar__checkout {
  padding: 12px 24px;
  border: none;
  border-radius: 24px;
  background: #ffc300;
  color: #222;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.shop-cart-bar__checkout:disabled {
  background: #555;
  color: #999;
  cursor: not-allowed;
}
</style>
