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

export async function signUp(email, password, username) {
  const body = { email, password }
  if (username) body.username = username

  const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return parseResponse(response)
}

export async function signIn(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseResponse(response)
}

export async function getCurrentUser(token) {
  const accessToken = token ?? localStorage.getItem('access_token')
  if (!accessToken) {
    throw new Error('UNAUTHORIZED')
  }

  const response = await fetch(
    `${API_BASE_URL}/api/auth/me?token=${encodeURIComponent(accessToken)}`,
  )
  return parseResponse(response)
}

export async function checkSupabaseHealth() {
  const response = await fetch(`${API_BASE_URL}/api/health/supabase`)
  return parseResponse(response)
}
