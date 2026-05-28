const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

function parseDetail(data) {
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail) && data.detail[0]?.msg) {
    return data.detail.map((item) => item.msg).join('；')
  }
  return data.message || '请求失败'
}

async function parseResponse(response) {
  const contentType = response.headers.get('content-type') ?? ''
  let data = {}
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = {}
    }
  }
  if (!response.ok) {
    const err = new Error(parseDetail(data))
    err.status = response.status
    throw err
  }
  return data
}

function authHeaders() {
  const token = localStorage.getItem('access_token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

/** 异步记录点菜（不阻塞 UI，失败仅 console 警告） */
export function recordOrder(dishName, dishPrice = null, quantity = 1) {
  const token = localStorage.getItem('access_token')
  if (!token) return Promise.resolve(null)

  return fetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      dish_name: dishName,
      dish_price: dishPrice,
      quantity,
    }),
  })
    .then(async (response) => {
      if (response.ok) return response.json()
      const err = await response.json().catch(() => ({}))
      console.warn('[点菜记录失败]', parseDetail(err))
      return null
    })
    .catch((e) => {
      console.warn('[点菜记录失败]', e)
      return null
    })
}

export async function fetchOrderHistory(limit = 50, offset = 0) {
  const token = localStorage.getItem('access_token')
  if (!token) {
    throw new Error('UNAUTHORIZED')
  }

  const response = await fetch(
    `${API_BASE_URL}/api/orders?limit=${limit}&offset=${offset}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  return parseResponse(response)
}

export async function recordOrderBatch(items) {
  const results = await Promise.allSettled(
    items.map((item) => recordOrder(item.name, item.price, item.qty)),
  )
  return results.filter((r) => r.status === 'fulfilled' && r.value).length
}
