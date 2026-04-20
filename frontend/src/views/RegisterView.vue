<template>
  <AuthPageShell>
    <template #title>注册</template>
    <template #subtitle>创建你的账号</template>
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
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          maxlength="10"
          show-password
          clearable
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" class="auth-btn">注册</el-button>
      </el-form-item>
    </el-form>
    <div class="auth-footer">
      <router-link to="/login">已有账号？去登录</router-link>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { validateUsername, validatePassword } from '@/utils/authValidation'
import AuthPageShell from '@/components/AuthPageShell.vue'

const router = useRouter()
const auth = useAuthStore()

const formRef = ref()
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
  confirmPassword: ''
})

function validateConfirmPassword(_rule, value, callback) {
  if (value === undefined || value === null || value === '') {
    callback(new Error('请再次输入密码'))
    return
  }
  validatePassword(_rule, value, (err) => {
    if (err) {
      callback(err)
      return
    }
    if (value !== form.password) {
      callback(new Error('两次输入的密码不一致'))
      return
    }
    callback()
  })
}

const rules = {
  username: [{ validator: validateUsername, trigger: 'blur' }],
  password: [{ validator: validatePassword, trigger: 'blur' }],
  confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }]
}

async function onSubmit() {
  await formRef.value?.validate().catch(() => Promise.reject())
  loading.value = true
  try {
    await auth.register({
      username: form.username.trim(),
      password: form.password
    })
    ElMessage.success('注册成功')
    router.replace('/')
  } catch {
    /* 错误已由 request 拦截器提示 */
  } finally {
    loading.value = false
  }
}
</script>
