import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api'

const TOKEN_KEY = 'pm_token'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const user = ref(null)

  const isLoggedIn = computed(() => !!token.value)

  function setToken(t) {
    token.value = t || ''
    if (t) localStorage.setItem(TOKEN_KEY, t)
    else localStorage.removeItem(TOKEN_KEY)
  }

  async function fetchProfile() {
    if (!token.value) return
    try {
      user.value = await authApi.me()
    } catch {
      setToken('')
      user.value = null
    }
  }

  async function login(payload) {
    const data = await authApi.login(payload)
    setToken(data.token)
    user.value = data.user
    return data
  }

  async function register(payload) {
    const data = await authApi.register(payload)
    setToken(data.token)
    user.value = data.user
    return data
  }

  function logout() {
    setToken('')
    user.value = null
  }

  return {
    token,
    user,
    isLoggedIn,
    login,
    register,
    logout,
    fetchProfile
  }
})
