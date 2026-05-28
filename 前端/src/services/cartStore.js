import { ref, computed } from 'vue'
import { recordOrder } from './orderApi.js'

const STORAGE_KEY = 'leiting_cart'

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export const cartItems = ref(loadCart())
export const activeShopId = ref(null)

export const cartCount = computed(() =>
  cartItems.value.reduce((sum, item) => sum + item.qty, 0),
)

export const cartTotal = computed(() =>
  cartItems.value.reduce((sum, item) => sum + item.price * item.qty, 0),
)

export const currentShopCart = computed(() => {
  if (!activeShopId.value) return []
  return cartItems.value.filter((item) => item.shopId === activeShopId.value)
})

export const currentShopCartTotal = computed(() =>
  currentShopCart.value.reduce((sum, item) => sum + item.price * item.qty, 0),
)

export const currentShopCartCount = computed(() =>
  currentShopCart.value.reduce((sum, item) => sum + item.qty, 0),
)

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems.value))
}

export function setActiveShop(shopId) {
  activeShopId.value = shopId
}

export function addToCart(shop, menuItem) {
  setActiveShop(shop.id)
  const existing = cartItems.value.find(
    (item) => item.shopId === shop.id && item.itemId === menuItem.id,
  )
  if (existing) {
    existing.qty += 1
  } else {
    cartItems.value.push({
      shopId: shop.id,
      shopName: shop.name,
      itemId: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      emoji: menuItem.emoji,
      qty: 1,
    })
  }
  persist()
  recordOrder(menuItem.name, menuItem.price, 1)
}

export function changeQty(shopId, itemId, delta) {
  const idx = cartItems.value.findIndex(
    (item) => item.shopId === shopId && item.itemId === itemId,
  )
  if (idx === -1) return
  cartItems.value[idx].qty += delta
  if (cartItems.value[idx].qty <= 0) {
    cartItems.value.splice(idx, 1)
  }
  persist()
}

export function clearShopCart(shopId) {
  cartItems.value = cartItems.value.filter((item) => item.shopId !== shopId)
  persist()
}

export function clearCart() {
  cartItems.value = []
  persist()
}

export function getItemQty(shopId, itemId) {
  const item = cartItems.value.find(
    (i) => i.shopId === shopId && i.itemId === itemId,
  )
  return item?.qty ?? 0
}
