<script setup>
import { ref, computed, onMounted } from 'vue'
import PromoActionCards from './components/PromoActionCards.vue'
import LoginModal from './components/LoginModal.vue'
import VipOpenPage from './components/VipOpenPage.vue'
import FlashSalePage from './components/FlashSalePage.vue'
import OrderPage from './components/order/OrderPage.vue'
import { getCurrentUser } from './services/authApi.js'
import { loadUser, saveUser, logout, applyMeData, getAccessToken } from './services/userStore.js'
import { cartCount, addToCart as addItemToCart } from './services/cartStore.js'
import { RESTAURANTS } from './data/orderData.js'

const searchQuery = ref('')
const activeCategory = ref('all')

const promoCardsRef = ref(null)
const showLoginModal = ref(false)
const showVipPage = ref(false)
const showFlashPage = ref(false)
const showUserMenu = ref(false)
const showOrderPage = ref(false)
const orderInitialShopId = ref(null)
const pendingCheckout = ref(false)
const user = ref(loadUser())

const categories = [
  { id: 'all', name: '全部', icon: '⚡' },
  { id: 'hot', name: '热销', icon: '🔥' },
  { id: 'fast', name: '极速达', icon: '🚀' },
  { id: 'rice', name: '盖饭', icon: '🍚' },
  { id: 'noodle', name: '面食', icon: '🍜' },
  { id: 'bbq', name: '烧烤', icon: '🍢' },
  { id: 'drink', name: '饮品', icon: '🧋' },
  { id: 'dessert', name: '甜点', icon: '🍰' },
]

const restaurants = [
  {
    id: 1,
    name: '川味小馆',
    category: 'hot',
    rating: 4.9,
    sales: '月售 3200+',
    time: '25 分钟',
    fee: '¥3 起送',
    tags: ['招牌', '辣'],
    emoji: '🌶️',
    badge: '闪电达',
  },
  {
    id: 2,
    name: '日式拉面屋',
    category: 'noodle',
    rating: 4.8,
    sales: '月售 2100+',
    time: '30 分钟',
    fee: '¥20 起送',
    tags: ['豚骨', '人气'],
    emoji: '🍜',
    badge: null,
  },
  {
    id: 3,
    name: '碳火烧烤铺',
    category: 'bbq',
    rating: 4.7,
    sales: '月售 1800+',
    time: '35 分钟',
    fee: '¥15 起送',
    tags: ['深夜', '套餐'],
    emoji: '🍢',
    badge: '热销',
  },
  {
    id: 4,
    name: '轻食能量站',
    category: 'fast',
    rating: 4.9,
    sales: '月售 4500+',
    time: '18 分钟',
    fee: '¥0 配送',
    tags: ['健康', '低卡'],
    emoji: '🥗',
    badge: '极速',
  },
  {
    id: 5,
    name: '港式茶餐厅',
    category: 'rice',
    rating: 4.6,
    sales: '月售 2900+',
    time: '28 分钟',
    fee: '¥10 起送',
    tags: ['经典', '套餐'],
    emoji: '🍛',
    badge: null,
  },
  {
    id: 6,
    name: '甜蜜工坊',
    category: 'dessert',
    rating: 4.8,
    sales: '月售 1600+',
    time: '22 分钟',
    fee: '¥12 起送',
    tags: ['甜品', '下午茶'],
    emoji: '🧁',
    badge: '新品',
  },
]

const dishes = [
  { name: '麻辣牛肉盖饭', shop: '川味小馆', price: 28, orig: 35, emoji: '🍚' },
  { name: '招牌豚骨拉面', shop: '日式拉面屋', price: 32, orig: 38, emoji: '🍜' },
  { name: '炭烤五花肉', shop: '碳火烧烤铺', price: 45, orig: 58, emoji: '🥩' },
  { name: '凯撒鸡胸沙拉', shop: '轻食能量站', price: 26, orig: 32, emoji: '🥗' },
  { name: '杨枝甘露', shop: '甜蜜工坊', price: 18, orig: 22, emoji: '🥤' },
  { name: '叉烧饭套餐', shop: '港式茶餐厅', price: 36, orig: 42, emoji: '🍱' },
]

const filteredRestaurants = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return restaurants.filter((r) => {
    const matchCat = activeCategory.value === 'all' || r.category === activeCategory.value
    const matchSearch = !q || r.name.toLowerCase().includes(q) || r.tags.some((t) => t.includes(q))
    return matchCat && matchSearch
  })
})

function addToCart(dish) {
  const shop = RESTAURANTS.find((s) => s.name === dish.shop)
  const menuItem = shop?.menu.find((m) => m.name === dish.name)
  if (shop && menuItem) {
    addItemToCart(shop, menuItem)
  }
}

function openOrderPage(shopId = null) {
  orderInitialShopId.value = shopId
  showOrderPage.value = true
  document.body.style.overflow = 'hidden'
}

function closeOrderPage() {
  showOrderPage.value = false
  orderInitialShopId.value = null
  document.body.style.overflow = ''
}

function handleOrderNow() {
  openOrderPage()
}

function handleOpenCart() {
  openOrderPage()
}

function handleOrderLoginRequired() {
  pendingCheckout.value = true
  showLoginModal.value = true
}

function handleOrderSuccess() {
  pendingCheckout.value = false
}

const DISH_LIBRARY = [
  '红烧肉', '糖醋排骨', '鱼香肉丝', '麻婆豆腐', '宫保鸡丁', '酸菜鱼',
  '水煮牛肉', '蒜蓉西兰花', '地三鲜', '北京烤鸭', '小笼包', '煎饺',
  '春卷', '蛋挞', '杨枝甘露',
]

const WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const coupons = ref([
  { title: '满20减5', desc: '订单满 ¥20 可用', tag: '¥5' },
  { title: '满50减10', desc: '订单满 ¥50 可用', tag: '¥10' },
  { title: '8折券', desc: '最高减 ¥30', tag: '8折' },
])

const showSpecialModal = ref(false)
const weeklyDeals = ref([])
const todaySpecialDeals = ref([])
const todayWeekLabel = ref('')

function randomDish() {
  return DISH_LIBRARY[Math.floor(Math.random() * DISH_LIBRARY.length)]
}

function randomSpecialPrice() {
  const price = (Math.random() * 25 + 12).toFixed(1)
  return `¥${price}`
}

function pickUniqueDishes(count, exclude = []) {
  const available = DISH_LIBRARY.filter((d) => !exclude.includes(d))
  const result = []
  const pool = [...available]
  while (result.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length)
    result.push(pool.splice(idx, 1)[0])
  }
  return result
}

function getTodayWeekIndex() {
  const day = new Date().getDay()
  return day === 0 ? 6 : day - 1
}

function generateSpecialOffers() {
  const todayIdx = getTodayWeekIndex()
  todayWeekLabel.value = WEEK_LABELS[todayIdx]

  const weekly = WEEK_LABELS.map((day, i) => ({
    day,
    dish: randomDish(),
    price: randomSpecialPrice(),
    isToday: i === todayIdx,
  }))
  weeklyDeals.value = weekly

  const todayDish = weekly[todayIdx].dish
  todaySpecialDeals.value = pickUniqueDishes(3, [todayDish]).map((dish) => ({
    dish,
    price: randomSpecialPrice(),
  }))
}

function openSpecialModal() {
  generateSpecialOffers()
  showSpecialModal.value = true
  document.body.style.overflow = 'hidden'
}

function closeSpecialModal() {
  showSpecialModal.value = false
  document.body.style.overflow = ''
}

function refreshUserState() {
  user.value = loadUser()
  promoCardsRef.value?.refreshUser()
}

function handlePromoNavigate(url) {
  if (url === '/vip/open') {
    showVipPage.value = true
  } else if (url === '/flash-sale') {
    showFlashPage.value = true
  }
}

function handleLoginRequired() {
  showLoginModal.value = true
}

function handleLoginSuccess() {
  refreshUserState()
  promoCardsRef.value?.resumePendingAction()
  if (pendingCheckout.value) {
    pendingCheckout.value = false
  }
}

function handleNavLogin() {
  if (user.value.loggedIn) {
    showUserMenu.value = !showUserMenu.value
    return
  }
  showLoginModal.value = true
}

function handleLogout() {
  logout()
  showUserMenu.value = false
  refreshUserState()
}

async function initAuth() {
  const token = getAccessToken()
  if (!token) return

  try {
    const meData = await getCurrentUser(token)
    user.value = applyMeData(meData)
  } catch {
    logout()
    user.value = loadUser()
  }
}

onMounted(() => {
  initAuth()
  document.addEventListener('click', () => {
    showUserMenu.value = false
  })
})

function handleCouponClaimed(coupon) {
  if (!coupons.value.find((c) => c.title === coupon.title)) {
    coupons.value.push({ title: coupon.title, desc: coupon.desc, tag: '¥15' })
  }
}

function handleOpenVip() {
  const current = loadUser()
  saveUser({ ...current, isVip: true })
  showVipPage.value = false
  refreshUserState()
}
</script>

<template>
  <div class="leiting">
    <!-- 背景装饰 -->
    <div class="bg-glow bg-glow--1" aria-hidden="true" />
    <div class="bg-glow bg-glow--2" aria-hidden="true" />
    <div class="bg-grid" aria-hidden="true" />

    <!-- 导航栏 -->
    <header class="nav">
      <div class="nav__inner">
        <a href="#" class="brand">
          <span class="brand__icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M18 2L8 18h8l-2 12 14-20h-8l2-8z"
                fill="url(#bolt)"
                stroke="#ffd54f"
                stroke-width="1.2"
              />
              <defs>
                <linearGradient id="bolt" x1="8" y1="2" x2="24" y2="30">
                  <stop stop-color="#ffe082" />
                  <stop offset="1" stop-color="#ff9800" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <span class="brand__text">
            <strong>雷霆</strong>
            <small>闪电外卖</small>
          </span>
        </a>

        <div class="nav__search">
          <svg class="nav__search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" />
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="搜索商家、菜品..."
            aria-label="搜索"
          />
        </div>

        <div class="nav__actions">
          <button class="nav__loc" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 21s7-4.5 7-11a7 7 0 10-14 0c0 6.5 7 11 7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            朝阳区
          </button>
          <button class="nav__cart" type="button" aria-label="购物车" @click="handleOpenCart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M2 2h3l2.5 12h11l3-8H6" />
            </svg>
            <span v-if="cartCount" class="nav__cart-badge">{{ cartCount }}</span>
          </button>
          <div class="nav__user" @click.stop>
            <button class="nav__login" type="button" @click="handleNavLogin">
              {{ user.loggedIn ? user.username : '登录' }}
            </button>
            <div v-if="user.loggedIn && showUserMenu" class="nav__user-menu">
              <p class="nav__user-email">{{ user.email }}</p>
              <button type="button" class="nav__logout" @click="handleLogout">退出登录</button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Hero -->
    <section class="hero">
      <div class="hero__content">
        <div class="hero__badge">
          <span class="pulse-dot" />
          平均送达 28 分钟
        </div>
        <h1 class="hero__title">
          雷霆送达
          <span class="hero__title-accent">每一口都趁热</span>
        </h1>
        <p class="hero__desc">
          精选周边优质商家，闪电配送团队全程保温追踪。<br />
          新用户首单立减，会员天天免配送费。
        </p>
        <div class="hero__cta">
          <button class="btn btn--primary" type="button" @click="handleOrderNow">立即点餐</button>
          <button class="btn btn--ghost" type="button" @click="openSpecialModal">查看特惠</button>
        </div>
        <div class="hero__stats">
          <div class="stat">
            <strong>500+</strong>
            <span>合作商家</span>
          </div>
          <div class="stat">
            <strong>4.9</strong>
            <span>用户评分</span>
          </div>
          <div class="stat">
            <strong>98%</strong>
            <span>准时率</span>
          </div>
        </div>
      </div>

      <div class="hero__visual">
        <div class="hero__card hero__card--main">
          <div class="hero__card-glow" />
          <span class="hero__emoji">🍱</span>
          <div class="hero__card-info">
            <span class="hero__card-tag">今日推荐</span>
            <h3>豪华便当套餐</h3>
            <p>川味小馆 · 28分钟送达</p>
            <div class="hero__card-price">
              <strong>¥28</strong>
              <span>¥35</span>
            </div>
          </div>
        </div>
        <div class="hero__float hero__float--1">⚡ 闪电达</div>
        <div class="hero__float hero__float--2">🔥 月售 3200+</div>
        <div class="hero__float hero__float--3">⭐ 4.9 分</div>
      </div>
    </section>

    <!-- 分类 -->
    <section class="section">
      <div class="section__head">
        <h2>美食分类</h2>
        <span class="section__hint">左右滑动浏览更多</span>
      </div>
      <div class="categories">
        <button
          v-for="cat in categories"
          :key="cat.id"
          class="category"
          :class="{ 'category--active': activeCategory === cat.id }"
          type="button"
          @click="activeCategory = cat.id"
        >
          <span class="category__icon">{{ cat.icon }}</span>
          <span class="category__name">{{ cat.name }}</span>
        </button>
      </div>
    </section>

    <!-- 优惠活动卡片组 -->
    <section class="section">
      <div class="section__head">
        <h2>活动中心</h2>
        <span class="section__hint">限时 · 会员 · 闪购</span>
      </div>
      <PromoActionCards
        ref="promoCardsRef"
        @navigate="handlePromoNavigate"
        @login-required="handleLoginRequired"
        @coupon-claimed="handleCouponClaimed"
      />
    </section>

    <!-- 商家列表 -->
    <section class="section">
      <div class="section__head">
        <h2>附近好店</h2>
        <span class="section__count">{{ filteredRestaurants.length }} 家营业中</span>
      </div>

      <div v-if="filteredRestaurants.length" class="restaurants">
        <article v-for="shop in filteredRestaurants" :key="shop.id" class="shop-card">
          <div class="shop-card__cover">
            <span class="shop-card__emoji">{{ shop.emoji }}</span>
            <span v-if="shop.badge" class="shop-card__badge">{{ shop.badge }}</span>
          </div>
          <div class="shop-card__body">
            <div class="shop-card__top">
              <h3>{{ shop.name }}</h3>
              <span class="shop-card__rating">⭐ {{ shop.rating }}</span>
            </div>
            <p class="shop-card__meta">{{ shop.sales }} · {{ shop.time }} · {{ shop.fee }}</p>
            <div class="shop-card__tags">
              <span v-for="tag in shop.tags" :key="tag" class="shop-card__tag">{{ tag }}</span>
            </div>
          </div>
          <button class="shop-card__order" type="button" @click.stop="openOrderPage(shop.id)">去点餐</button>
        </article>
      </div>
      <div v-else class="empty">
        <span>🔍</span>
        <p>没有找到匹配的商家，换个关键词试试</p>
      </div>
    </section>

    <!-- 热门菜品 -->
    <section class="section">
      <div class="section__head">
        <h2>人气菜品</h2>
        <button class="section__link" type="button">查看全部 →</button>
      </div>
      <div class="dishes">
        <article v-for="(dish, i) in dishes" :key="i" class="dish-card">
          <div class="dish-card__img">{{ dish.emoji }}</div>
          <div class="dish-card__body">
            <h4>{{ dish.name }}</h4>
            <p>{{ dish.shop }}</p>
            <div class="dish-card__price">
              <strong>¥{{ dish.price }}</strong>
              <span>¥{{ dish.orig }}</span>
            </div>
          </div>
          <button class="dish-card__add" type="button" aria-label="加入购物车" @click="addToCart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </article>
      </div>
    </section>

    <!-- 底部 -->
    <footer class="footer">
      <div class="footer__grid">
        <div class="footer__brand">
          <span class="brand__icon brand__icon--sm">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M18 2L8 18h8l-2 12 14-20h-8l2-8z" fill="#ff9800" />
            </svg>
          </span>
          <strong>雷霆外卖</strong>
          <p>闪电送达，美味不打折</p>
        </div>
        <div class="footer__col">
          <h4>服务</h4>
          <a href="#">商家入驻</a>
          <a href="#">骑手招募</a>
          <a href="#">企业订餐</a>
        </div>
        <div class="footer__col">
          <h4>帮助</h4>
          <a href="#">用户协议</a>
          <a href="#">隐私政策</a>
          <a href="#">联系客服</a>
        </div>
        <div class="footer__col">
          <h4>关注我们</h4>
          <div class="footer__social">
            <span>微信</span>
            <span>微博</span>
            <span>抖音</span>
          </div>
        </div>
      </div>
      <div class="footer__bottom">
        <p>© 2026 雷霆外卖 · 前端展示页面</p>
        <p class="footer__tech">Vue 3 + Vite 驱动</p>
      </div>
    </footer>

    <!-- 特惠模态框 -->
    <Teleport to="body">
      <div
        v-if="showSpecialModal"
        class="special-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="special-modal-title"
        @click.self="closeSpecialModal"
      >
        <div class="special-modal">
          <header class="special-modal__header">
            <h2 id="special-modal-title" class="special-modal__title">⚡ 雷霆特惠中心</h2>
            <p class="special-modal__subtitle">每次打开随机刷新 · 惊喜不断</p>
          </header>

          <!-- 区块A：本周每日特价 -->
          <section class="special-block special-block--a">
            <h3 class="special-block__title">本周每日特价</h3>
            <ul class="special-block__list">
              <li
                v-for="item in weeklyDeals"
                :key="item.day"
                class="special-block__item"
                :class="{ 'special-block__item--today': item.isToday }"
              >
                <span class="special-block__line">
                  {{ item.day }}：{{ item.dish }} - 特价{{ item.price }}
                </span>
                <span v-if="item.isToday" class="special-block__today-tag">今天</span>
              </li>
            </ul>
          </section>

          <!-- 区块B：今日特别优惠 -->
          <section class="special-block special-block--b">
            <h3 class="special-block__title">
              今日特别优惠
              <small>（{{ todayWeekLabel }}）</small>
            </h3>
            <ul class="special-block__list special-block__list--grid">
              <li
                v-for="(item, i) in todaySpecialDeals"
                :key="i"
                class="special-today-card"
              >
                <span class="special-today-card__name">{{ item.dish }}</span>
                <span class="special-today-card__price">{{ item.price }}</span>
              </li>
            </ul>
          </section>

          <!-- 区块C：我的优惠券 -->
          <section class="special-block special-block--c">
            <h3 class="special-block__title">我的优惠券</h3>
            <ul class="coupon-list">
              <li v-for="(coupon, i) in coupons" :key="i" class="coupon-card">
                <span class="coupon-card__tag">{{ coupon.tag }}</span>
                <div class="coupon-card__info">
                  <strong>{{ coupon.title }}</strong>
                  <span>{{ coupon.desc }}</span>
                </div>
              </li>
            </ul>
          </section>

          <!-- 区块D：返回上级 -->
          <section class="special-block special-block--d">
            <button class="special-back-btn" type="button" @click="closeSpecialModal">
              返回上级
            </button>
          </section>
        </div>
      </div>
    </Teleport>

    <LoginModal
      :show="showLoginModal"
      @close="showLoginModal = false"
      @success="handleLoginSuccess"
    />
    <VipOpenPage :show="showVipPage" @close="showVipPage = false" @open-vip="handleOpenVip" />
    <FlashSalePage :show="showFlashPage" @close="showFlashPage = false" />
    <OrderPage
      :show="showOrderPage"
      :is-logged-in="user.loggedIn"
      :initial-shop-id="orderInitialShopId"
      @close="closeOrderPage"
      @login-required="handleOrderLoginRequired"
      @order-success="handleOrderSuccess"
    />
  </div>
</template>

<style scoped>
.leiting {
  --bg-deep: #0a0e17;
  --bg-card: rgba(18, 24, 38, 0.85);
  --bg-elevated: rgba(28, 36, 54, 0.9);
  --border: rgba(255, 213, 79, 0.12);
  --border-hover: rgba(255, 213, 79, 0.35);
  --gold: #ffd54f;
  --gold-bright: #ffe082;
  --gold-dim: #ff9800;
  --text: #c8d0e0;
  --text-muted: #7a8499;
  --text-bright: #f0f4ff;
  --accent-blue: #5c9eff;
  --radius: 16px;
  --radius-sm: 10px;
  --shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  --shadow-gold: 0 4px 24px rgba(255, 193, 7, 0.15);

  position: relative;
  min-height: 100vh;
  background: var(--bg-deep);
  color: var(--text);
  overflow-x: hidden;
}

/* 背景 */
.bg-glow {
  position: fixed;
  border-radius: 50%;
  filter: blur(120px);
  pointer-events: none;
  z-index: 0;
}
.bg-glow--1 {
  width: 600px;
  height: 600px;
  top: -200px;
  right: -100px;
  background: radial-gradient(circle, rgba(255, 152, 0, 0.18) 0%, transparent 70%);
}
.bg-glow--2 {
  width: 500px;
  height: 500px;
  bottom: 10%;
  left: -150px;
  background: radial-gradient(circle, rgba(92, 158, 255, 0.12) 0%, transparent 70%);
}
.bg-grid {
  position: fixed;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 213, 79, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 213, 79, 0.03) 1px, transparent 1px);
  background-size: 48px 48px;
  pointer-events: none;
  z-index: 0;
  mask-image: radial-gradient(ellipse 80% 60% at 50% 30%, black 20%, transparent 80%);
}

/* 导航 */
.nav {
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(20px) saturate(1.4);
  background: rgba(10, 14, 23, 0.82);
  border-bottom: 1px solid var(--border);
}
.nav__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  gap: 24px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  flex-shrink: 0;
}
.brand__icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.2), rgba(255, 152, 0, 0.1));
  border-radius: 12px;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-gold);
}
.brand__icon svg {
  width: 24px;
  height: 24px;
}
.brand__icon--sm {
  width: 32px;
  height: 32px;
}
.brand__icon--sm svg {
  width: 18px;
  height: 18px;
}
.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.brand__text strong {
  font-size: 20px;
  font-weight: 900;
  color: var(--text-bright);
  letter-spacing: 2px;
}
.brand__text small {
  font-size: 11px;
  color: var(--gold);
  letter-spacing: 3px;
  font-weight: 500;
}

.nav__search {
  flex: 1;
  max-width: 420px;
  position: relative;
}
.nav__search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 18px;
  color: var(--text-muted);
  pointer-events: none;
}
.nav__search input {
  width: 100%;
  padding: 11px 16px 11px 42px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-bright);
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.nav__search input::placeholder {
  color: var(--text-muted);
}
.nav__search input:focus {
  border-color: var(--border-hover);
  box-shadow: 0 0 0 3px rgba(255, 213, 79, 0.08);
}

.nav__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.nav__loc {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  font-size: 13px;
  transition: border-color 0.2s, color 0.2s;
}
.nav__loc svg {
  width: 16px;
  height: 16px;
  color: var(--gold);
}
.nav__loc:hover {
  border-color: var(--border-hover);
  color: var(--text-bright);
}
.nav__cart {
  position: relative;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-bright);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, transform 0.2s;
}
.nav__cart svg {
  width: 20px;
  height: 20px;
}
.nav__cart:hover {
  border-color: var(--border-hover);
  transform: scale(1.05);
}
.nav__cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--gold-bright), var(--gold-dim));
  color: #1a1200;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav__login {
  padding: 10px 22px;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, var(--gold-bright), var(--gold-dim));
  color: #1a1200;
  font-size: 14px;
  font-weight: 700;
  transition: transform 0.2s, box-shadow 0.2s;
}
.nav__login:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-gold);
}

.nav__user {
  position: relative;
}

.nav__user-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 180px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(18, 24, 38, 0.96);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  z-index: 200;
}

.nav__user-email {
  margin: 0 0 10px;
  padding: 0 4px;
  font-size: 12px;
  color: var(--text-muted);
  word-break: break-all;
}

.nav__logout {
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 213, 79, 0.3);
  background: transparent;
  color: var(--gold);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.nav__logout:hover {
  background: rgba(255, 213, 79, 0.1);
}

/* Hero */
.hero {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 56px 24px 48px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  align-items: center;
}
.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 213, 79, 0.1);
  border: 1px solid var(--border);
  color: var(--gold);
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 20px;
}
.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
  animation: pulse 2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.85); }
}
.hero__title {
  margin: 0 0 16px;
  font-size: clamp(36px, 5vw, 56px);
  font-weight: 900;
  line-height: 1.15;
  color: var(--text-bright);
  letter-spacing: -1px;
}
.hero__title-accent {
  display: block;
  background: linear-gradient(90deg, var(--gold-bright), var(--gold-dim));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.hero__desc {
  margin: 0 0 28px;
  font-size: 16px;
  line-height: 1.7;
  color: var(--text-muted);
}
.hero__cta {
  display: flex;
  gap: 14px;
  margin-bottom: 40px;
}
.btn {
  padding: 14px 28px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 600;
  border: none;
  transition: transform 0.2s, box-shadow 0.2s;
}
.btn--primary {
  background: linear-gradient(135deg, var(--gold-bright), var(--gold-dim));
  color: #1a1200;
  box-shadow: var(--shadow-gold);
}
.btn--primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(255, 193, 7, 0.3);
}
.btn--ghost {
  background: transparent;
  color: var(--text-bright);
  border: 1px solid var(--border);
}
.btn--ghost:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}
.hero__stats {
  display: flex;
  gap: 36px;
}
.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.stat strong {
  font-size: 28px;
  font-weight: 900;
  color: var(--text-bright);
  background: linear-gradient(90deg, var(--gold-bright), var(--gold-dim));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.stat span {
  font-size: 13px;
  color: var(--text-muted);
}

/* Hero visual */
.hero__visual {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 380px;
}
.hero__card {
  position: relative;
  width: 280px;
  padding: 32px 28px;
  border-radius: 24px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow), var(--shadow-gold);
  animation: float 6s ease-in-out infinite;
}
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}
.hero__card-glow {
  position: absolute;
  inset: -1px;
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.2), transparent 50%, rgba(92, 158, 255, 0.1));
  z-index: -1;
}
.hero__emoji {
  font-size: 72px;
  display: block;
  margin-bottom: 16px;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3));
}
.hero__card-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 6px;
  background: rgba(255, 152, 0, 0.2);
  color: var(--gold);
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 8px;
}
.hero__card-info h3 {
  margin: 0 0 6px;
  font-size: 20px;
  color: var(--text-bright);
}
.hero__card-info p {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--text-muted);
}
.hero__card-price strong {
  font-size: 24px;
  color: var(--gold);
  font-weight: 800;
}
.hero__card-price span {
  margin-left: 8px;
  font-size: 14px;
  color: var(--text-muted);
  text-decoration: line-through;
}
.hero__float {
  position: absolute;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-bright);
  backdrop-filter: blur(8px);
  white-space: nowrap;
  animation: float 5s ease-in-out infinite;
}
.hero__float--1 {
  top: 10%;
  right: 5%;
  animation-delay: -1s;
  color: var(--gold);
}
.hero__float--2 {
  bottom: 20%;
  left: 0;
  animation-delay: -2.5s;
}
.hero__float--3 {
  top: 50%;
  right: -5%;
  animation-delay: -0.5s;
}

/* Sections */
.section {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px 48px;
}
.section__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 20px;
}
.section__head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-bright);
}
.section__hint,
.section__count {
  font-size: 13px;
  color: var(--text-muted);
}
.section__link {
  background: none;
  border: none;
  color: var(--gold);
  font-size: 14px;
  font-weight: 500;
  padding: 0;
  transition: opacity 0.2s;
}
.section__link:hover {
  opacity: 0.8;
}

/* Categories */
.categories {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
  scrollbar-width: none;
}
.categories::-webkit-scrollbar {
  display: none;
}
.category {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
  min-width: 88px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text);
  transition: all 0.25s;
}
.category:hover {
  border-color: var(--border-hover);
  transform: translateY(-3px);
}
.category--active {
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.15), rgba(255, 152, 0, 0.08));
  border-color: var(--gold);
  color: var(--text-bright);
  box-shadow: var(--shadow-gold);
}
.category__icon {
  font-size: 28px;
  line-height: 1;
}
.category__name {
  font-size: 13px;
  font-weight: 500;
}

/* Restaurants */
.restaurants {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.shop-card {
  display: flex;
  flex-direction: column;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--bg-card);
  overflow: hidden;
  transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
}
.shop-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-4px);
  box-shadow: var(--shadow);
}
.shop-card__cover {
  position: relative;
  height: 120px;
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.08), rgba(92, 158, 255, 0.06));
  display: flex;
  align-items: center;
  justify-content: center;
}
.shop-card__emoji {
  font-size: 52px;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2));
}
.shop-card__badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 10px;
  border-radius: 6px;
  background: linear-gradient(135deg, var(--gold-bright), var(--gold-dim));
  color: #1a1200;
  font-size: 11px;
  font-weight: 700;
}
.shop-card__body {
  padding: 16px;
  flex: 1;
}
.shop-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.shop-card__top h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-bright);
}
.shop-card__rating {
  font-size: 13px;
  color: var(--gold);
  font-weight: 600;
}
.shop-card__meta {
  margin: 0 0 10px;
  font-size: 12px;
  color: var(--text-muted);
}
.shop-card__tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.shop-card__tag {
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 11px;
  color: var(--text-muted);
}
.shop-card__order {
  margin: 0 16px 16px;
  padding: 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: transparent;
  color: var(--gold);
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
}
.shop-card__order:hover {
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.15), rgba(255, 152, 0, 0.08));
  border-color: var(--gold);
}

.empty {
  text-align: center;
  padding: 48px;
  color: var(--text-muted);
}
.empty span {
  font-size: 40px;
  display: block;
  margin-bottom: 12px;
}

/* Dishes */
.dishes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}
.dish-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--bg-card);
  transition: border-color 0.25s, transform 0.25s;
}
.dish-card:hover {
  border-color: var(--border-hover);
  transform: translateX(4px);
}
.dish-card__img {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(255, 213, 79, 0.1), rgba(92, 158, 255, 0.08));
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  flex-shrink: 0;
}
.dish-card__body {
  flex: 1;
  min-width: 0;
}
.dish-card__body h4 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-bright);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dish-card__body p {
  margin: 0 0 4px;
  font-size: 12px;
  color: var(--text-muted);
}
.dish-card__price strong {
  font-size: 16px;
  color: var(--gold);
  font-weight: 700;
}
.dish-card__price span {
  margin-left: 6px;
  font-size: 12px;
  color: var(--text-muted);
  text-decoration: line-through;
}
.dish-card__add {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, var(--gold-bright), var(--gold-dim));
  color: #1a1200;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: transform 0.2s;
}
.dish-card__add svg {
  width: 16px;
  height: 16px;
}
.dish-card__add:hover {
  transform: scale(1.1);
}

/* Footer */
.footer {
  position: relative;
  z-index: 1;
  margin-top: 24px;
  border-top: 1px solid var(--border);
  background: rgba(6, 8, 14, 0.6);
}
.footer__grid {
  max-width: 1200px;
  margin: 0 auto;
  padding: 48px 24px 32px;
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: 32px;
}
.footer__brand {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.footer__brand strong {
  font-size: 18px;
  color: var(--text-bright);
}
.footer__brand p {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
}
.footer__col h4 {
  margin: 0 0 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-bright);
}
.footer__col a {
  display: block;
  margin-bottom: 10px;
  font-size: 13px;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.2s;
}
.footer__col a:hover {
  color: var(--gold);
}
.footer__social {
  display: flex;
  gap: 10px;
}
.footer__social span {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-muted);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
.footer__social span:hover {
  border-color: var(--border-hover);
  color: var(--gold);
}
.footer__bottom {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 24px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.footer__bottom p {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
}
.footer__tech {
  color: var(--gold) !important;
  opacity: 0.7;
}

/* Responsive */
@media (max-width: 960px) {
  .hero {
    grid-template-columns: 1fr;
    text-align: center;
    padding-top: 32px;
  }
  .hero__cta {
    justify-content: center;
  }
  .hero__stats {
    justify-content: center;
  }
  .hero__visual {
    min-height: 300px;
  }
  .restaurants,
  .dishes {
    grid-template-columns: 1fr 1fr;
  }
  .footer__grid {
    grid-template-columns: 1fr 1fr;
  }
  .nav__loc {
    display: none;
  }
}

@media (max-width: 640px) {
  .nav__inner {
    flex-wrap: wrap;
    gap: 12px;
  }
  .nav__search {
    order: 3;
    max-width: 100%;
    flex: 1 0 100%;
  }
  .restaurants,
  .dishes {
    grid-template-columns: 1fr;
  }
  .footer__grid {
    grid-template-columns: 1fr;
  }
  .footer__bottom {
    flex-direction: column;
    gap: 8px;
    text-align: center;
  }
  .hero__float--3 {
    display: none;
  }
}

/* 特惠模态框 */
.special-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(6, 8, 14, 0.72);
  backdrop-filter: blur(6px);
  animation: specialFadeIn 0.25s ease;
}

@keyframes specialFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.special-modal {
  width: 100%;
  max-width: 640px;
  max-height: min(90vh, 860px);
  overflow-y: auto;
  padding: 28px 24px 24px;
  border-radius: 20px;
  background: linear-gradient(160deg, #141c2e 0%, #0f1524 100%);
  border: 1px solid rgba(255, 213, 79, 0.2);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  animation: specialSlideUp 0.3s ease;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 213, 79, 0.3) transparent;
}

@keyframes specialSlideUp {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.special-modal__header {
  text-align: center;
  margin-bottom: 22px;
}

.special-modal__title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 800;
  color: #f0f4ff;
  letter-spacing: 1px;
}

.special-modal__subtitle {
  margin: 0;
  font-size: 13px;
  color: #7a8499;
}

.special-block {
  margin-bottom: 16px;
  padding: 18px;
  border-radius: 14px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.special-block__title {
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 700;
  color: #f0f4ff;
}

.special-block__title small {
  font-size: 13px;
  font-weight: 500;
  color: #ffd54f;
}

.special-block--a {
  background: linear-gradient(135deg, rgba(255, 152, 0, 0.12), rgba(255, 87, 34, 0.06));
  border: 1px solid rgba(255, 152, 0, 0.25);
}

.special-block--b {
  background: linear-gradient(135deg, rgba(92, 158, 255, 0.12), rgba(99, 102, 241, 0.06));
  border: 1px solid rgba(92, 158, 255, 0.25);
}

.special-block--c {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(5, 150, 105, 0.06));
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.special-block--d {
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 4px 0 0;
  margin-bottom: 0;
  text-align: center;
}

.special-block__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.special-block__list--grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.special-block__item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  font-size: 14px;
  color: #c8d0e0;
  flex-wrap: wrap;
}

.special-block__item--today {
  background: rgba(255, 213, 79, 0.12);
  border: 1px solid rgba(255, 213, 79, 0.35);
  color: #f0f4ff;
}

.special-block__line {
  flex: 1;
  font-size: 14px;
  color: inherit;
}

.special-block__item--today .special-block__line {
  font-weight: 600;
}

.special-block__today-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe082, #ff9800);
  color: #1a1200;
  font-size: 11px;
  font-weight: 700;
}

.special-today-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 14px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(92, 158, 255, 0.2);
  text-align: center;
}

.special-today-card__name {
  font-size: 14px;
  font-weight: 600;
  color: #f0f4ff;
  line-height: 1.3;
}

.special-today-card__price {
  font-size: 18px;
  font-weight: 800;
  color: #5c9eff;
}

.coupon-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.coupon-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px dashed rgba(16, 185, 129, 0.35);
}

.coupon-card__tag {
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  border-radius: 12px;
  background: linear-gradient(135deg, #34d399, #059669);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.coupon-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.coupon-card__info strong {
  font-size: 15px;
  color: #f0f4ff;
}

.coupon-card__info span {
  font-size: 12px;
  color: #7a8499;
}

.special-back-btn {
  width: 100%;
  max-width: 280px;
  padding: 14px 28px;
  border-radius: 999px;
  border: 1px solid rgba(255, 213, 79, 0.35);
  background: rgba(255, 213, 79, 0.08);
  color: #ffd54f;
  font-size: 15px;
  font-weight: 700;
  transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
}

.special-back-btn:hover {
  background: rgba(255, 213, 79, 0.16);
  transform: translateY(-1px);
  box-shadow: 0 4px 20px rgba(255, 193, 7, 0.15);
}

@media (max-width: 640px) {
  .special-overlay {
    padding: 12px;
    align-items: flex-end;
  }

  .special-modal {
    max-height: 92vh;
    border-radius: 20px 20px 16px 16px;
    padding: 22px 16px 18px;
  }

  .special-block__list--grid {
    grid-template-columns: 1fr;
  }

  .special-block__item {
    font-size: 13px;
  }
}
</style>
