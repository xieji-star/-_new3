<script setup>
import { ref, watch } from 'vue'
import { signIn, signUp, getCurrentUser } from '../services/authApi.js'
import { applyAuthSession } from '../services/userStore.js'

defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'success'])

const mode = ref('login')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const loginForm = ref({ email: '', password: '' })
const registerForm = ref({ email: '', username: '', password: '', confirmPassword: '' })

watch(
  () => mode.value,
  () => {
    errorMsg.value = ''
    successMsg.value = ''
  },
)

function resetForms() {
  loginForm.value = { email: '', password: '' }
  registerForm.value = { email: '', username: '', password: '', confirmPassword: '' }
  errorMsg.value = ''
  successMsg.value = ''
  mode.value = 'login'
}

function handleClose() {
  resetForms()
  emit('close')
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function validatePassword(password) {
  return password.length >= 6
}

async function handleLogin() {
  errorMsg.value = ''
  successMsg.value = ''

  const { email, password } = loginForm.value
  if (!validateEmail(email)) {
    errorMsg.value = '请输入有效的邮箱地址'
    return
  }
  if (!password) {
    errorMsg.value = '请输入密码'
    return
  }

  loading.value = true
  try {
    const signInData = await signIn(email.trim(), password)
    const meData = await getCurrentUser(signInData.access_token)
    applyAuthSession(signInData, meData)
    emit('success')
    handleClose()
  } catch (err) {
    if (err.status === 401) {
      errorMsg.value = err.message || '邮箱或密码错误'
    } else if (err.status === 503) {
      errorMsg.value = '后端未连接 Supabase，请检查服务端配置'
    } else if (!navigator.onLine) {
      errorMsg.value = '网络异常，请稍后重试'
    } else {
      errorMsg.value = err.message || '登录失败，请稍后重试'
    }
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  errorMsg.value = ''
  successMsg.value = ''

  const { email, username, password, confirmPassword } = registerForm.value
  if (!validateEmail(email)) {
    errorMsg.value = '请输入有效的邮箱地址'
    return
  }
  if (username && !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    errorMsg.value = '昵称需为 3-20 位字母、数字或下划线'
    return
  }
  if (!validatePassword(password)) {
    errorMsg.value = '密码长度至少 6 位'
    return
  }
  if (password !== confirmPassword) {
    errorMsg.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  try {
    const res = await signUp(email.trim(), password, username.trim() || undefined)
    successMsg.value = res.message || '注册成功，请查收验证邮件后登录'
    mode.value = 'login'
    loginForm.value.email = email.trim()
    loginForm.value.password = ''
  } catch (err) {
    if (err.status === 400) {
      errorMsg.value = err.message || '注册失败，邮箱可能已被使用'
    } else if (err.status === 422) {
      errorMsg.value = err.message || '注册信息不符合要求'
    } else if (err.status === 503) {
      errorMsg.value = '后端未连接 Supabase，请检查服务端配置'
    } else if (!navigator.onLine) {
      errorMsg.value = '网络异常，请稍后重试'
    } else {
      errorMsg.value = err.message || '注册失败，请稍后重试'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="login-overlay" @click.self="handleClose">
      <div class="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button class="login-modal__close" type="button" aria-label="关闭" @click="handleClose">×</button>
        <h2 id="login-title" class="login-modal__title">⚡ 雷霆外卖</h2>
        <p class="login-modal__desc">{{ mode === 'login' ? '使用邮箱登录' : '注册成为雷霆用户' }}</p>

        <div class="login-modal__tabs">
          <button
            type="button"
            class="login-tab"
            :class="{ 'login-tab--active': mode === 'login' }"
            @click="mode = 'login'"
          >
            登录
          </button>
          <button
            type="button"
            class="login-tab"
            :class="{ 'login-tab--active': mode === 'register' }"
            @click="mode = 'register'"
          >
            注册
          </button>
        </div>

        <p v-if="errorMsg" class="login-modal__error">{{ errorMsg }}</p>
        <p v-if="successMsg" class="login-modal__success">{{ successMsg }}</p>

        <form v-if="mode === 'login'" class="login-form" @submit.prevent="handleLogin">
          <label class="login-field">
            <span>邮箱</span>
            <input
              v-model="loginForm.email"
              type="email"
              placeholder="user@example.com"
              autocomplete="email"
            />
          </label>
          <label class="login-field">
            <span>密码</span>
            <input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              autocomplete="current-password"
            />
          </label>
          <button class="login-modal__submit" type="submit" :disabled="loading">
            {{ loading ? '登录中...' : '登录' }}
          </button>
        </form>

        <form v-else class="login-form" @submit.prevent="handleRegister">
          <label class="login-field">
            <span>邮箱</span>
            <input
              v-model="registerForm.email"
              type="email"
              placeholder="user@example.com"
              autocomplete="email"
            />
          </label>
          <label class="login-field">
            <span>昵称（可选）</span>
            <input
              v-model="registerForm.username"
              type="text"
              placeholder="3-20位字母、数字或下划线"
              autocomplete="username"
            />
          </label>
          <label class="login-field">
            <span>密码</span>
            <input
              v-model="registerForm.password"
              type="password"
              placeholder="至少 6 位"
              autocomplete="new-password"
            />
          </label>
          <label class="login-field">
            <span>确认密码</span>
            <input
              v-model="registerForm.confirmPassword"
              type="password"
              placeholder="再次输入密码"
              autocomplete="new-password"
            />
          </label>
          <button class="login-modal__submit" type="submit" :disabled="loading">
            {{ loading ? '注册中...' : '注册' }}
          </button>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.login-overlay {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(6, 8, 14, 0.72);
  backdrop-filter: blur(6px);
}

.login-modal {
  position: relative;
  width: 100%;
  max-width: 420px;
  padding: 32px 28px 24px;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
}

.login-modal__close {
  position: absolute;
  top: 14px;
  right: 16px;
  width: 32px;
  height: 32px;
  border: none;
  background: #f3f4f6;
  border-radius: 50%;
  font-size: 20px;
  line-height: 1;
  color: #666;
  cursor: pointer;
}

.login-modal__title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 800;
  color: #111;
}

.login-modal__desc {
  margin: 0 0 20px;
  font-size: 14px;
  color: #666;
}

.login-modal__tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  padding: 4px;
  border-radius: 999px;
  background: #f3f4f6;
}

.login-tab {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #666;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.login-tab--active {
  background: #fff;
  color: #ff9800;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-field span {
  font-size: 13px;
  font-weight: 600;
  color: #444;
}

.login-field input {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1.5px solid #e5e7eb;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.login-field input:focus {
  border-color: #ff9800;
}

.login-modal__submit {
  width: 100%;
  margin-top: 6px;
  padding: 14px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe082, #ff9800);
  color: #1a1200;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.2s;
}

.login-modal__submit:disabled {
  opacity: 0.65;
  cursor: wait;
}

.login-modal__error {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #dc2626;
  font-size: 13px;
}

.login-modal__success {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #ecfdf5;
  color: #059669;
  font-size: 13px;
}
</style>
