const APP_STATE_KEY = 'leiting_app'

const defaultAppState = {
  isNewUser: true,
  isVip: false,
  claimedNewUserCoupon: false,
}

function loadAppState() {
  try {
    const raw = localStorage.getItem(APP_STATE_KEY)
    return raw ? { ...defaultAppState, ...JSON.parse(raw) } : { ...defaultAppState }
  } catch {
    return { ...defaultAppState }
  }
}

export function saveAppState(partial) {
  const next = { ...loadAppState(), ...partial }
  localStorage.setItem(APP_STATE_KEY, JSON.stringify(next))
  return next
}

export function getAccessToken() {
  return localStorage.getItem('access_token')
}

export function setAuthSession({ access_token, token_type }) {
  localStorage.setItem('access_token', access_token)
  if (token_type) {
    localStorage.setItem('token_type', token_type)
  }
}

export function setUserProfile(user, profile) {
  localStorage.setItem(
    'user',
    JSON.stringify({
      id: user.id,
      email: user.email ?? '',
      username: profile?.username ?? user.email?.split('@')[0] ?? '',
    }),
  )
}

export function loadUser() {
  const token = getAccessToken()
  let profile = null
  try {
    const raw = localStorage.getItem('user')
    profile = raw ? JSON.parse(raw) : null
  } catch {
    profile = null
  }
  const app = loadAppState()

  return {
    loggedIn: !!(token && profile),
    token,
    id: profile?.id ?? null,
    username: profile?.username ?? '',
    email: profile?.email ?? '',
    ...app,
  }
}

export function saveUser(state) {
  if (state.token) {
    localStorage.setItem('access_token', state.token)
  }
  if (state.username || state.email || state.id) {
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: state.id,
        username: state.username,
        email: state.email,
      }),
    )
  }
  saveAppState({
    isNewUser: state.isNewUser,
    isVip: state.isVip,
    claimedNewUserCoupon: state.claimedNewUserCoupon,
  })
}

export function applyAuthSession(signInData, meData) {
  setAuthSession({
    access_token: signInData.access_token,
    token_type: signInData.token_type,
  })
  setUserProfile(meData.user, meData.profile)
  saveAppState({ isNewUser: false })
  return loadUser()
}

export function applyMeData(meData) {
  const token = getAccessToken()
  if (!token) return loadUser()
  setUserProfile(meData.user, meData.profile)
  return loadUser()
}

export function logout() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('token_type')
  localStorage.removeItem('user')
  localStorage.removeItem(APP_STATE_KEY)
}
