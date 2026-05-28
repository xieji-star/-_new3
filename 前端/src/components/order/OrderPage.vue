<script setup>
import { ref, computed, watch } from 'vue'
import {
  RESTAURANTS,
  ORDER_CATEGORIES,
  SORT_OPTIONS,
  FILTER_CHIPS,
  ADDRESS_PRESETS,
} from '../../data/orderData.js'
import { cartCount, cartItems, currentShopCart, clearCart, clearShopCart } from '../../services/cartStore.js'
import { fetchOrderHistory, recordOrderBatch } from '../../services/orderApi.js'
import AddressModal from './AddressModal.vue'
import ShopDetail from './ShopDetail.vue'
import CartDrawer from './CartDrawer.vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  isLoggedIn: { type: Boolean, default: false },
  initialShopId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'login-required', 'order-success'])

const view = ref('list')
const selectedShop = ref(null)
const showAddressModal = ref(false)
const showCartDrawer = ref(false)
const showCheckoutToast = ref(false)
const checkoutLoading = ref(false)
const orderHistory = ref([])
const historyLoading = ref(false)

const recentDishes = computed(() => {
  const seen = new Set()
  const list = []
  for (const item of orderHistory.value) {
    if (seen.has(item.dish_name)) continue
    seen.add(item.dish_name)
    const shop = RESTAURANTS.find((s) =>
      s.menu.some((m) => m.name === item.dish_name),
    )
    list.push({
      id: item.id,
      dish: item.dish_name,
      shopName: shop?.name ?? '雷霆外卖',
      emoji: shop?.emoji ?? '🍱',
      price: item.dish_price,
      time: formatOrderTime(item.order_time),
    })
    if (list.length >= 8) break
  }
  return list
})

const address = ref(
  JSON.parse(localStorage.getItem('leiting_address') || 'null') || ADDRESS_PRESETS[0],
)

const orderSearch = ref('')
const activeCategory = ref('all')
const sortBy = ref('default')
const activeFilters = ref([])

const filteredShops = computed(() => {
  let list = [...RESTAURANTS]

  if (activeCategory.value !== 'all') {
    list = list.filter((s) => s.category === activeCategory.value)
  }

  const q = orderSearch.value.trim().toLowerCase()
  if (q) {
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.tags.some((t) => t.includes(q)) ||
        s.menu.some((m) => m.name.toLowerCase().includes(q)),
    )
  }

  for (const f of activeFilters.value) {
    if (f === 'freeDelivery') list = list.filter((s) => s.freeDelivery)
    if (f === 'discount') list = list.filter((s) => s.promo)
    if (f === 'newShop') list = list.filter((s) => s.isNew)
    if (f === 'brand') list = list.filter((s) => s.isBrand)
  }

  switch (sortBy.value) {
    case 'sales':
      list.sort((a, b) => b.monthlySales - a.monthlySales)
      break
    case 'distance':
      list.sort((a, b) => a.distance - b.distance)
      break
    case 'delivery':
      list.sort((a, b) => a.deliveryTime - b.deliveryTime)
      break
    case 'minOrder':
      list.sort((a, b) => a.minOrder - b.minOrder)
      break
    default:
      list.sort((a, b) => b.rating - a.rating || b.monthlySales - a.monthlySales)
  }

  return list
})

function saveAddress(addr) {
  address.value = addr
  localStorage.setItem('leiting_address', JSON.stringify(addr))
}

function toggleFilter(id) {
  const idx = activeFilters.value.indexOf(id)
  if (idx === -1) activeFilters.value.push(id)
  else activeFilters.value.splice(idx, 1)
}

function openShop(shop) {
  selectedShop.value = shop
  view.value = 'shop'
}

function handleBack() {
  view.value = 'list'
  selectedShop.value = null
}

function formatOrderTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = now - d
  if (diff < 86400000) {
    return `今天 ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  }
  if (diff < 172800000) return '昨天'
  return `${d.getMonth() + 1}/${d.getDate()}`
}

async function loadOrderHistory() {
  if (!props.isLoggedIn) {
    orderHistory.value = []
    return
  }
  historyLoading.value = true
  try {
    const res = await fetchOrderHistory(50, 0)
    orderHistory.value = res.data ?? []
  } catch {
    orderHistory.value = []
  } finally {
    historyLoading.value = false
  }
}

async function handleCheckout() {
  if (!props.isLoggedIn) {
    emit('login-required')
    return
  }

  const items =
    view.value === 'shop' && selectedShop.value
      ? [...currentShopCart.value]
      : [...cartItems.value]

  if (!items.length) return

  checkoutLoading.value = true
  try {
    await recordOrderBatch(items)
    if (view.value === 'shop' && selectedShop.value) {
      clearShopCart(selectedShop.value.id)
    } else {
      clearCart()
    }
    await loadOrderHistory()
    showCheckoutToast.value = true
    setTimeout(() => {
      showCheckoutToast.value = false
      emit('order-success')
      if (view.value === 'shop') handleBack()
    }, 1800)
  } finally {
    checkoutLoading.value = false
  }
}

function handleClose() {
  view.value = 'list'
  selectedShop.value = null
  emit('close')
}

function reorder(order) {
  const shop = RESTAURANTS.find((s) => s.name === order.shopName)
  if (shop) openShop(shop)
}

function reorderDish(item) {
  const shop = RESTAURANTS.find((s) => s.menu.some((m) => m.name === item.dish))
  if (shop) openShop(shop)
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      loadOrderHistory()
      if (props.initialShopId) {
        const shop = RESTAURANTS.find((s) => s.id === props.initialShopId)
        if (shop) openShop(shop)
      }
    } else {
      view.value = 'list'
      selectedShop.value = null
    }
  },
)

watch(
  () => props.isLoggedIn,
  () => {
    if (props.show) loadOrderHistory()
  },
)
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="order-page">
      <!-- 顶部地址栏（美团风格） -->
      <header v-if="view === 'list'" class="order-header">
        <button type="button" class="order-header__back" @click="handleClose">←</button>
        <button type="button" class="order-header__addr" @click="showAddressModal = true">
          <span class="order-header__addr-icon">📍</span>
          <div class="order-header__addr-text">
            <strong>{{ address.label }}</strong>
            <span>{{ address.detail || '点击切换地址' }}</span>
          </div>
          <span class="order-header__addr-arrow">›</span>
        </button>
        <button type="button" class="order-header__cart" @click="showCartDrawer = true">
          🛒
          <span v-if="cartCount" class="order-header__badge">{{ cartCount }}</span>
        </button>
      </header>

      <!-- 商家列表 -->
      <div v-if="view === 'list'" class="order-list-view">
        <!-- 搜索 -->
        <div class="order-search">
          <input
            v-model="orderSearch"
            type="search"
            placeholder="搜索商家、商品名称"
          />
        </div>

        <!-- 最近点过 / 点菜历史 -->
        <section v-if="!orderSearch && (recentDishes.length || historyLoading)" class="order-recent">
          <h3>
            {{ isLoggedIn ? '我的点菜历史' : '最近点过' }}
            <span v-if="historyLoading" class="order-recent__loading">加载中...</span>
          </h3>
          <div v-if="recentDishes.length" class="order-recent__scroll">
            <button
              v-for="item in recentDishes"
              :key="item.id"
              type="button"
              class="order-recent__item"
              @click="reorderDish(item)"
            >
              <span>{{ item.emoji }}</span>
              <strong>{{ item.dish }}</strong>
              <small>{{ item.shopName }} · {{ item.time }}</small>
            </button>
          </div>
          <p v-else-if="isLoggedIn && !historyLoading" class="order-recent__empty">
            还没有点菜记录，快去下单吧
          </p>
        </section>

        <!-- 完整历史列表（已登录） -->
        <section v-if="isLoggedIn && orderHistory.length && !orderSearch" class="order-history">
          <h3>全部点菜记录 <small>共 {{ orderHistory.length }} 条</small></h3>
          <ul class="order-history__list">
            <li v-for="row in orderHistory" :key="row.id" class="order-history__row">
              <div class="order-history__main">
                <strong>{{ row.dish_name }}</strong>
                <span>×{{ row.quantity }}</span>
              </div>
              <div class="order-history__meta">
                <span v-if="row.dish_price">¥{{ row.dish_price }}</span>
                <span>{{ formatOrderTime(row.order_time) }}</span>
              </div>
            </li>
          </ul>
        </section>

        <!-- 分类 -->
        <div class="order-cats">
          <button
            v-for="cat in ORDER_CATEGORIES"
            :key="cat.id"
            type="button"
            class="order-cat"
            :class="{ 'order-cat--active': activeCategory === cat.id }"
            @click="activeCategory = cat.id"
          >
            <span>{{ cat.icon }}</span>
            {{ cat.name }}
          </button>
        </div>

        <!-- 排序 -->
        <div class="order-sort">
          <button
            v-for="opt in SORT_OPTIONS"
            :key="opt.id"
            type="button"
            class="order-sort__item"
            :class="{ 'order-sort__item--active': sortBy === opt.id }"
            @click="sortBy = opt.id"
          >
            {{ opt.name }}
          </button>
        </div>

        <!-- 筛选 -->
        <div class="order-filters">
          <button
            v-for="chip in FILTER_CHIPS"
            :key="chip.id"
            type="button"
            class="order-filter"
            :class="{ 'order-filter--active': activeFilters.includes(chip.id) }"
            @click="toggleFilter(chip.id)"
          >
            {{ chip.name }}
          </button>
        </div>

        <!-- 商家卡片 -->
        <div class="order-shops">
          <p class="order-shops__count">共 {{ filteredShops.length }} 家商家</p>
          <article
            v-for="shop in filteredShops"
            :key="shop.id"
            class="order-shop-card"
            @click="openShop(shop)"
          >
            <div class="order-shop-card__cover">
              <span>{{ shop.emoji }}</span>
              <span v-if="shop.badge" class="order-shop-card__badge">{{ shop.badge }}</span>
            </div>
            <div class="order-shop-card__body">
              <div class="order-shop-card__top">
                <h3>{{ shop.name }}</h3>
                <span v-if="shop.isBrand" class="order-shop-card__brand">品牌</span>
              </div>
              <p class="order-shop-card__meta">
                ⭐ {{ shop.rating }} · 月售 {{ shop.monthlySales }}+ · {{ shop.deliveryTime }}分钟 · {{ shop.distance }}km
              </p>
              <p class="order-shop-card__fee">
                起送 ¥{{ shop.minOrder }} · 配送 ¥{{ shop.deliveryFee }}
                <span v-if="shop.freeDelivery" class="order-shop-card__free">免配送费</span>
              </p>
              <div class="order-shop-card__tags">
                <span class="order-shop-card__promo">{{ shop.promo }}</span>
                <span v-for="tag in shop.tags" :key="tag">{{ tag }}</span>
              </div>
            </div>
          </article>
          <div v-if="!filteredShops.length" class="order-empty">
            暂无符合条件的商家
          </div>
        </div>
      </div>

      <!-- 店铺详情 -->
      <ShopDetail
        v-else-if="selectedShop"
        :shop="selectedShop"
        @back="handleBack"
        @checkout="handleCheckout"
      />

      <AddressModal
        :show="showAddressModal"
        :current-address="address"
        @close="showAddressModal = false"
        @select="saveAddress"
      />

      <CartDrawer
        :show="showCartDrawer"
        @close="showCartDrawer = false"
        @checkout="handleCheckout"
      />

      <Transition name="toast">
        <div v-if="showCheckoutToast" class="order-toast">
          ✅ 下单成功！骑手正在赶来
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style scoped>
.order-page {
  position: fixed;
  inset: 0;
  z-index: 1400;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.order-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: #ffc300;
}

.order-header__back {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  font-size: 16px;
  cursor: pointer;
}

.order-header__addr {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  text-align: left;
  min-width: 0;
}

.order-header__addr-text {
  flex: 1;
  min-width: 0;
}

.order-header__addr-text strong {
  display: block;
  font-size: 14px;
  color: #222;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.order-header__addr-text span {
  font-size: 11px;
  color: #888;
}

.order-header__addr-arrow {
  color: #999;
  font-size: 18px;
}

.order-header__cart {
  position: relative;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  font-size: 20px;
  cursor: pointer;
}

.order-header__badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ff6633;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.order-list-view {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 24px;
}

.order-search {
  padding: 12px 14px;
  background: #ffc300;
}

.order-search input {
  width: 100%;
  padding: 10px 14px;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  background: #fff;
  outline: none;
}

.order-recent {
  padding: 14px;
  background: #fff;
  margin-bottom: 8px;
}

.order-recent h3 {
  margin: 0 0 10px;
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-recent__loading {
  font-size: 12px;
  font-weight: 400;
  color: #999;
}

.order-recent__empty {
  margin: 0;
  font-size: 13px;
  color: #999;
}

.order-history {
  padding: 14px;
  background: #fff;
  margin-bottom: 8px;
}

.order-history h3 {
  margin: 0 0 12px;
  font-size: 15px;
}

.order-history h3 small {
  font-size: 12px;
  font-weight: 400;
  color: #999;
}

.order-history__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.order-history__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #f5f5f5;
}

.order-history__main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-history__main strong {
  font-size: 14px;
}

.order-history__main span {
  font-size: 12px;
  color: #999;
}

.order-history__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 12px;
  color: #888;
}

.order-history__meta span:first-child {
  color: #ff6633;
  font-weight: 600;
}

.order-recent__scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
}

.order-recent__item {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 80px;
  padding: 10px 8px;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fafafa;
  cursor: pointer;
}

.order-recent__item span {
  font-size: 28px;
}

.order-recent__item strong {
  font-size: 12px;
  text-align: center;
}

.order-recent__item small {
  font-size: 10px;
  color: #999;
  text-align: center;
}

.order-cats {
  display: flex;
  gap: 8px;
  padding: 12px 14px;
  overflow-x: auto;
  background: #fff;
  scrollbar-width: none;
}

.order-cats::-webkit-scrollbar {
  display: none;
}

.order-cat {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border: none;
  border-radius: 10px;
  background: #f5f5f5;
  font-size: 12px;
  color: #666;
  cursor: pointer;
}

.order-cat span {
  font-size: 22px;
}

.order-cat--active {
  background: #fff8e1;
  color: #ff6633;
  font-weight: 600;
}

.order-sort {
  display: flex;
  gap: 0;
  padding: 0 14px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  overflow-x: auto;
}

.order-sort__item {
  flex-shrink: 0;
  padding: 12px 14px;
  border: none;
  background: none;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  border-bottom: 2px solid transparent;
}

.order-sort__item--active {
  color: #222;
  font-weight: 600;
  border-bottom-color: #ffc300;
}

.order-filters {
  display: flex;
  gap: 8px;
  padding: 10px 14px;
  background: #fff;
  overflow-x: auto;
}

.order-filter {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 16px;
  border: 1px solid #eee;
  background: #fff;
  font-size: 12px;
  color: #666;
  cursor: pointer;
}

.order-filter--active {
  border-color: #ffc300;
  background: #fffbeb;
  color: #ff6633;
}

.order-shops {
  padding: 12px 14px;
}

.order-shops__count {
  margin: 0 0 10px;
  font-size: 12px;
  color: #999;
}

.order-shop-card {
  display: flex;
  gap: 12px;
  padding: 14px;
  margin-bottom: 10px;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.order-shop-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.order-shop-card__cover {
  position: relative;
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  border-radius: 8px;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
}

.order-shop-card__badge {
  position: absolute;
  top: 0;
  left: 0;
  padding: 2px 6px;
  border-radius: 8px 0 8px 0;
  background: #ff6633;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}

.order-shop-card__body {
  flex: 1;
  min-width: 0;
}

.order-shop-card__top {
  display: flex;
  align-items: center;
  gap: 6px;
}

.order-shop-card__top h3 {
  margin: 0;
  font-size: 16px;
}

.order-shop-card__brand {
  padding: 1px 6px;
  border-radius: 4px;
  background: #ffc300;
  font-size: 10px;
  font-weight: 700;
}

.order-shop-card__meta,
.order-shop-card__fee {
  margin: 4px 0 0;
  font-size: 12px;
  color: #888;
}

.order-shop-card__free {
  color: #ff6633;
  font-weight: 600;
}

.order-shop-card__tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.order-shop-card__tags span {
  padding: 2px 6px;
  border-radius: 4px;
  background: #fff5f0;
  color: #ff6633;
  font-size: 11px;
}

.order-shop-card__promo {
  background: #fff0f0 !important;
  border: 1px solid #ffccc7;
}

.order-empty {
  text-align: center;
  padding: 40px;
  color: #999;
}

.order-toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 16px 28px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  font-size: 15px;
  z-index: 1800;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.3s;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
}
</style>
