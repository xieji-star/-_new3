<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { loadUser, saveUser } from '../services/userStore.js'
import {
  fetchPromoCards,
  claimNewUserCoupon,
  isFlashSaleActive,
  trackEvent,
} from '../services/promoApi.js'

const emit = defineEmits(['navigate', 'login-required', 'coupon-claimed'])

const cards = ref([])
const loading = ref(true)
const user = ref(loadUser())
const flashActive = ref(isFlashSaleActive())
const loadingCardId = ref(null)
const pendingCardId = ref(null)

const toast = ref({ show: false, message: '', type: 'info' })
let toastTimer = null

function showToast(message, type = 'info') {
  clearTimeout(toastTimer)
  toast.value = { show: true, message, type }
  toastTimer = setTimeout(() => {
    toast.value.show = false
  }, 2800)
}

function getSubtitleLines(card) {
  return card.subtitle.split('\n')
}

function getButtonText(card) {
  if (card.id === 'vip' && user.value.isVip) return '已是会员'
  if (card.id === 'flash' && !flashActive.value) return '即将开始'
  return card.button_text
}

function isButtonDisabled(card) {
  if (loadingCardId.value === card.id) return true
  if (card.id === 'vip' && user.value.isVip) return true
  return false
}

async function loadCards() {
  loading.value = true
  try {
    const data = await fetchPromoCards()
    cards.value = data.cards
  } catch (err) {
    if (err.message === 'NETWORK_ERROR') {
      cards.value = [
        {
          id: 'new_user',
          title: '限时',
          subtitle: '新用户首单立减￥15\n注册即领·满30可用',
          button_text: '立即领取→',
          action_type: 'claim_coupon',
          action_data: { coupon_id: 101, condition: 'new_user' },
          theme_color: '#FF6B35',
        },
        {
          id: 'vip',
          title: '会员',
          subtitle: '雷霆会员免配送费\n开通月卡·全年省更多',
          button_text: '立即领取→',
          action_type: 'navigate',
          action_data: { url: '/vip/open' },
          theme_color: '#F5A623',
        },
        {
          id: 'flash',
          title: '闪购',
          subtitle: '午间闪购5折起\n11:00-14:00·准时必达',
          button_text: '立即领取→',
          action_type: 'navigate',
          action_data: { url: '/flash-sale' },
          theme_color: '#2D9CDB',
        },
      ]
    }
  } finally {
    loading.value = false
  }
}

function refreshUser() {
  user.value = loadUser()
  flashActive.value = isFlashSaleActive()
}

async function executeAction(card) {
  trackEvent(card.id, 'button_click')

  if (card.id === 'vip' && user.value.isVip) {
    showToast('您已是会员，享免配送费', 'info')
    return
  }

  if (card.id === 'flash' && !flashActive.value) {
    showToast('闪购未开始，敬请期待（11:00-14:00）', 'warning')
    return
  }

  if (card.action_type === 'claim_coupon') {
    loadingCardId.value = card.id
    try {
      const result = await claimNewUserCoupon(user.value.token, user.value)
      user.value.claimedNewUserCoupon = true
      saveUser(user.value)
      showToast('领取成功，去使用', 'success')
      emit('coupon-claimed', result.coupon)
      trackEvent(card.id, 'claim_success')
    } catch (err) {
      const map = {
        NETWORK_ERROR: '网络异常，请稍后重试',
        UNAUTHORIZED: '请先登录',
        NOT_NEW_USER: '您已不是新用户',
        ALREADY_CLAIMED: '已领取过',
      }
      showToast(map[err.message] || '活动已结束', 'error')
      trackEvent(card.id, 'claim_fail', { reason: err.message })
    } finally {
      loadingCardId.value = null
    }
    return
  }

  if (card.action_type === 'navigate') {
    trackEvent(card.id, 'navigate', { url: card.action_data.url })
    emit('navigate', card.action_data.url)
  }
}

function handleClaim(card) {
  if (isButtonDisabled(card)) return

  if (!user.value.loggedIn) {
    pendingCardId.value = card.id
    trackEvent(card.id, 'login_redirect')
    emit('login-required', card.id)
    return
  }

  executeAction(card)
}

function resumePendingAction() {
  refreshUser()
  if (!pendingCardId.value || !user.value.loggedIn) return
  const card = cards.value.find((c) => c.id === pendingCardId.value)
  pendingCardId.value = null
  if (card) executeAction(card)
}

defineExpose({ refreshUser, resumePendingAction })

let flashTimer = null

onMounted(() => {
  loadCards()
  flashActive.value = isFlashSaleActive()
  flashTimer = setInterval(() => {
    flashActive.value = isFlashSaleActive()
  }, 60000)
})

onUnmounted(() => {
  clearInterval(flashTimer)
  clearTimeout(toastTimer)
})
</script>

<template>
  <div class="promo-action-cards">
    <div v-if="loading" class="promo-action-cards__loading">加载优惠活动...</div>

    <div v-else class="promo-action-cards__grid">
      <article
        v-for="card in cards"
        :key="card.id"
        class="promo-card"
        :style="{ '--theme': card.theme_color }"
      >
        <div class="promo-card__bar" />
        <span class="promo-card__tag">{{ card.title }}</span>
        <h3 class="promo-card__heading">{{ getSubtitleLines(card)[0] }}</h3>
        <p class="promo-card__desc">{{ getSubtitleLines(card)[1] }}</p>
        <button
          type="button"
          class="promo-card__btn"
          :class="{
            'promo-card__btn--disabled': isButtonDisabled(card),
            'promo-card__btn--loading': loadingCardId === card.id,
          }"
          :disabled="isButtonDisabled(card)"
          @click="handleClaim(card)"
        >
          {{ loadingCardId === card.id ? '领取中...' : getButtonText(card) }}
        </button>
      </article>
    </div>

    <Teleport to="body">
      <Transition name="toast-fade">
        <div v-if="toast.show" class="promo-toast" :class="`promo-toast--${toast.type}`">
          {{ toast.message }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.promo-action-cards__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.promo-action-cards__loading {
  text-align: center;
  padding: 40px;
  color: #7a8499;
  font-size: 14px;
}

.promo-card {
  position: relative;
  padding: 20px;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
  min-height: 180px;
  display: flex;
  flex-direction: column;
}

.promo-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
}

.promo-card__bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--theme);
}

.promo-card__tag {
  display: inline-block;
  margin-bottom: 12px;
  font-size: 20px;
  font-weight: 800;
  color: var(--theme);
  line-height: 1.2;
}

.promo-card__heading {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
  color: #222;
  line-height: 1.4;
}

.promo-card__desc {
  margin: 0 0 18px;
  flex: 1;
  font-size: 14px;
  line-height: 1.4;
  color: #666;
}

.promo-card__btn {
  align-self: flex-start;
  padding: 9px 20px;
  border-radius: 40px;
  border: 1.5px solid var(--theme);
  background: #ffffff;
  color: var(--theme);
  font-size: 14px;
  font-weight: 600;
  transition: background 0.2s, color 0.2s, transform 0.1s;
}

.promo-card__btn:hover:not(:disabled) {
  background: var(--theme);
  color: #fff;
}

.promo-card__btn:active:not(:disabled) {
  transform: scale(0.96);
}

.promo-card__btn--disabled {
  opacity: 0.55;
  cursor: not-allowed;
  border-color: #ccc;
  color: #999;
}

.promo-card__btn--loading {
  opacity: 0.75;
  cursor: wait;
}

.promo-toast {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2000;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}

.promo-toast--success {
  background: #10b981;
  color: #fff;
}

.promo-toast--error {
  background: #ef4444;
  color: #fff;
}

.promo-toast--warning {
  background: #f59e0b;
  color: #fff;
}

.promo-toast--info {
  background: #3b82f6;
  color: #fff;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-12px);
}

@media (max-width: 640px) {
  .promo-action-cards__grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .promo-card {
    width: 100%;
  }
}
</style>
