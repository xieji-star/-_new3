const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const DEFAULT_CARDS = [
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

export function trackEvent(cardId, action, extra = {}) {
  console.info('[埋点]', { cardId, action, ...extra, ts: Date.now() })
}

export function isFlashSaleActive(now = new Date()) {
  const total = now.getHours() * 60 + now.getMinutes()
  return total >= 11 * 60 && total < 14 * 60
}

export async function fetchPromoCards() {
  if (!navigator.onLine) {
    throw new Error('NETWORK_ERROR')
  }
  await delay(400)
  return { cards: DEFAULT_CARDS.map((c) => ({ ...c })) }
}

export async function claimNewUserCoupon(token, user) {
  if (!navigator.onLine) {
    throw new Error('NETWORK_ERROR')
  }
  if (!token) {
    throw new Error('UNAUTHORIZED')
  }
  await delay(600)

  if (user.claimedNewUserCoupon) {
    throw new Error('ALREADY_CLAIMED')
  }
  if (!user.isNewUser) {
    throw new Error('NOT_NEW_USER')
  }

  return {
    success: true,
    coupon: { id: 101, title: '满30减15', desc: '新用户首单专享' },
  }
}
