import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/members'
  },
  {
    path: '/members',
    component: () => import('../pages/MembersPage.vue')
  },
  {
    path: '/members/:id',
    component: () => import('../pages/MemberDetailPage.vue')
  },
  {
    path: '/trainings',
    component: () => import('../pages/TrainingsPage.vue')
  },
  {
    path: '/finance',
    component: () => import('../pages/FinancePage.vue')
  },
  {
    path: '/share',
    component: () => import('../pages/SharePage.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
