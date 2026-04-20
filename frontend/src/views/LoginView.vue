<template>
  <AuthPageShell>
    <template #title>登录</template>
    <template #subtitle>欢迎回来</template>
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="onSubmit">
      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="form.username"
          maxlength="6"
          show-word-limit
          placeholder="1～6个字符，中文或英文"
          clearable
        />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          maxlength="10"
          show-word-limit
          placeholder="纯数字、纯英文或英文+数字，最多10位"
          show-password
          clearable
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" class="auth-btn">登录</el-button>
      </el-form-item>
    </el-form>
    <div class="auth-footer">
      <router-link to="/register">没有账号？去注册</router-link>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { validateUsername, validatePassword } from '@/utils/authValidation'
import AuthPageShell from '@/components/AuthPageShell.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const formRef = ref()
const loading = ref(false)
const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ validator: validateUsername, trigger: 'blur' }],
  password: [{ validator: validatePassword, trigger: 'blur' }]
}

async function onSubmit() {
  await formRef.value?.validate().catch(() => Promise.reject())
  loading.value = true
  try {
    await auth.login({
      username: form.username.trim(),
      password: form.password
    })
    ElMessage.success('登录成功')
    const redirect = route.query.redirect
    router.replace(typeof redirect === 'string' && redirect ? redirect : '/')
  } catch {
    /* 错误已由 request 拦截器提示 */
  } finally {
    loading.value = false
  }
}
</script>
