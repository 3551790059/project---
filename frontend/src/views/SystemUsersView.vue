<template>
  <div class="system-users-view">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="header-title">系统人员</span>
          <el-input
            v-model="searchQuery"
            placeholder="按用户名搜索（用于选择协作者）"
            clearable
            size="small"
            style="width: 260px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
      </template>

      <el-alert
        type="info"
        show-icon
        :closable="false"
        style="margin-bottom: 12px"
        title="系统人员是平台注册账号，可在项目详情页按用户名添加为协作者。"
      />

      <el-table :data="filteredUsers" style="width: 100%" v-loading="loading">
        <el-table-column label="序号" width="80">
          <template #default="{ $index }">
            {{ $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" min-width="160" />
        <el-table-column prop="id" label="用户ID" width="120" />
        <el-table-column label="注册时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && filteredUsers.length === 0" description="暂无系统人员" />
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api'

const loading = ref(false)
const users = ref([])
const searchQuery = ref('')

const filteredUsers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return users.value
  return users.value.filter((user) => String(user.username || '').toLowerCase().includes(query))
})

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const loadUsers = async () => {
  loading.value = true
  try {
    users.value = await authApi.getUsers()
  } catch (error) {
    ElMessage.error('加载系统人员失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.system-users-view {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
}
</style>
