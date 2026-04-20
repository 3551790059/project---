<template>
  <template v-if="isAuthLayout">
    <router-view />
  </template>
  <el-container v-else class="app-container">
    <el-aside :width="collapsed ? '64px' : '180px'" :class="{ 'aside-collapsed': collapsed }">
      <div class="logo" @click="toggleCollapse">
        <h2 v-if="!collapsed">项目管理系统</h2>
        <el-icon v-else class="logo-icon"><Menu /></el-icon>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#ffffff"
        text-color="#606266"
        active-text-color="#409eff"
        active-background-color="#ecf5ff"
        :collapse="collapsed"
        unique-opened
      >
        <el-menu-item index="/">
          <el-icon><DataLine /></el-icon>
          <span>数据统计</span>
        </el-menu-item>
        <el-sub-menu index="/projects">
          <template #title>
            <el-icon><FolderOpened /></el-icon>
            <span>项目管理</span>
          </template>
          <el-menu-item index="/projects">项目列表</el-menu-item>
          <el-menu-item index="/projects/timeline">时间线管理</el-menu-item>
          <el-menu-item index="/projects/issues">问题管理</el-menu-item>
      </el-sub-menu>
      <el-menu-item index="/todos">
        <el-icon><Calendar /></el-icon>
        <span>待办事项</span>
      </el-menu-item>
      <el-menu-item index="/members">
        <el-icon><User /></el-icon>
        <span>项目人员</span>
      </el-menu-item>
      <el-menu-item index="/system-users">
        <el-icon><UserFilled /></el-icon>
        <span>系统人员</span>
      </el-menu-item>
        <el-menu-item index="/groups">
          <el-icon><ChatLineRound /></el-icon>
          <span>群聊管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="main-header">
        <span class="header-title">{{ pageTitle }}</span>
        <div class="header-actions">
          <el-dropdown trigger="click">
            <div class="notify-trigger">
              <el-badge :value="notificationCount" :hidden="notificationCount === 0" :max="99">
                <el-icon class="notify-icon"><Bell /></el-icon>
              </el-badge>
            </div>
            <template #dropdown>
              <el-dropdown-menu class="notify-menu">
                <div class="notify-header">通知</div>
                <div v-if="notifications.length === 0" class="notify-empty">暂无通知</div>
                <div v-else class="notify-list">
                  <div v-for="item in notifications" :key="item.id" class="notify-item">
                    <div class="notify-text">{{ item.message }}</div>
                    <div class="notify-time">{{ formatNotifyTime(item.created_at) }}</div>
                  </div>
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-dropdown trigger="click" @command="handleUserCommand">
            <div class="user-dropdown-trigger">
              <el-avatar :size="28" class="user-avatar">
                {{ userInitial }}
              </el-avatar>
              <el-icon class="user-arrow"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Menu, Calendar, UserFilled, ArrowDown, Bell } from '@element-plus/icons-vue'
import { projectsApi } from '@/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const isAuthLayout = computed(() => ['/login', '/register'].includes(route.path))

onMounted(() => {
  if (!isAuthLayout.value && auth.isLoggedIn) {
    auth.fetchProfile()
    loadNotifications()
  }
})

function handleLogout() {
  auth.logout()
  router.push('/login')
}

function handleUserCommand(command) {
  if (command === 'logout') {
    handleLogout()
    return
  }
  if (command === 'profile') {
    ElMessage.info('个人信息功能建设中')
  }
}

const collapsed = ref(false)

const toggleCollapse = () => {
  collapsed.value = !collapsed.value
}

const activeMenu = computed(() => route.path)
const notifications = ref([])
const notificationCount = computed(() => notifications.value.length)

const userInitial = computed(() => {
  const name = auth.user?.username || ''
  return name ? name.slice(0, 1).toUpperCase() : 'U'
})

async function loadNotifications() {
  try {
    const rows = await projectsApi.getNotifications()
    notifications.value = Array.isArray(rows) ? rows : []
  } catch (error) {
    notifications.value = []
  }
}

function formatNotifyTime(time) {
  if (!time) return ''
  const date = new Date(time)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

const pageTitle = computed(() => {
  const titles = {
    '/': '数据统计',
    '/projects': '项目管理',
    '/projects/timeline': '时间线管理',
    '/projects/issues': '问题管理',
    '/todos': '待办事项',
    '/members': '项目人员',
    '/system-users': '系统人员',
    '/groups': '群聊管理'
  }
  return titles[route.path] || '项目管理系统'
})
</script>

<style scoped>
.app-container {
  height: 100vh;
  overflow: hidden;
}

/* 响应式布局 */
@media (max-width: 1366px) {
  .el-aside {
    width: 160px !important;
  }
  
  .el-aside:not(.aside-collapsed) {
    width: 160px !important;
  }
}

@media (max-width: 1280px) {
  .el-aside {
    width: 140px !important;
  }
  
  .el-aside:not(.aside-collapsed) {
    width: 140px !important;
  }
  
  .logo h2 {
    font-size: 16px;
  }
  
  .header-title {
    font-size: 18px;
  }
}

@media (max-width: 1024px) {
  .el-aside {
    width: 120px !important;
  }
  
  .el-aside:not(.aside-collapsed) {
    width: 120px !important;
  }
  
  .logo h2 {
    font-size: 14px;
  }
  
  .header-title {
    font-size: 16px;
  }
  
  .el-menu-item span {
    font-size: 12px;
  }
}

.el-aside {
  background-color: #ffffff;
  color: #606266;
  overflow-y: auto;
  border-right: 1px solid #e6e6e6;
  position: relative;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #e6e6e6;
  flex-shrink: 0;
  cursor: pointer;
  transition: all 0.3s;
}

.logo:hover {
  background-color: #f5f7fa;
}

.logo h2 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.logo-icon {
  font-size: 24px;
  color: #303133;
}

.aside-collapsed {
  overflow-y: hidden !important;
}

.main-header {
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.notify-trigger {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.notify-trigger:hover {
  background-color: #f5f7fa;
}

.notify-icon {
  font-size: 18px;
  color: #606266;
}

.user-dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 52px;
  height: 36px;
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
}

.user-dropdown-trigger:hover {
  background-color: #f5f7fa;
}

.user-avatar {
  background-color: #409eff;
  color: #fff;
  font-size: 14px;
}

.user-arrow {
  color: #909399;
  font-size: 12px;
}

:deep(.notify-menu) {
  width: 320px;
  max-height: 360px;
  overflow-y: auto;
  padding: 6px 0;
}

.notify-header {
  padding: 8px 12px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
}

.notify-empty {
  padding: 14px 12px;
  color: #909399;
  font-size: 13px;
}

.notify-list {
  padding: 4px 0;
}

.notify-item {
  padding: 10px 12px;
  border-bottom: 1px solid #f2f3f5;
}

.notify-text {
  font-size: 13px;
  line-height: 1.5;
  color: #303133;
}

.notify-time {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.header-user {
  font-size: 14px;
  color: #606266;
}

.header-title {
  font-size: 20px;
  font-weight: bold;
}

.el-main {
  background-color: #f0f2f5;
  padding: 0;
  overflow: hidden;
}
</style>
