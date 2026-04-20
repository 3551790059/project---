import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    name: 'Stats',
    component: () => import('@/views/StatsView.vue')
  },
  {
    path: '/projects',
    name: 'Projects',
    component: () => import('@/views/ProjectsView.vue')
  },
  {
    path: '/projects/:id',
    name: 'ProjectDetail',
    component: () => import('@/views/ProjectDetailView.vue')
  },
  {
    path: '/projects/timeline',
    name: 'Timeline',
    component: () => import('@/views/TimelineView.vue')
  },
  {
    path: '/projects/issues',
    name: 'Issues',
    component: () => import('@/views/IssuesView.vue')
  },
  {
    path: '/todos',
    name: 'Todos',
    component: () => import('@/views/TodoView.vue')
  },
  {
    path: '/system-users',
    name: 'SystemUsers',
    component: () => import('@/views/SystemUsersView.vue')
  },
  {
    path: '/members',
    name: 'Members',
    component: () => import('@/views/MembersView.vue')
  },
  {
    path: '/groups',
    name: 'GroupsChat',
    component: () => import('@/views/GroupsChatView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.public) {
    if (auth.isLoggedIn && (to.path === '/login' || to.path === '/register')) {
      next({ path: '/' })
    } else {
      next()
    }
    return
  }
  if (!auth.isLoggedIn) {
    next({ path: '/login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})

export default router
