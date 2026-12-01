import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import AuthPage from '../views/AuthPage.vue';

import TabPage from '@/views/TabPage.vue';
import { read } from '@/services/storage.js';
import { authReady, AuthService } from '@/services/auth.js';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: { name: 'profile' },
  },
  {
    path: '/auth',
    name: 'auth',
    component: AuthPage
  },
  {
    path: '/home',
    redirect: { name: 'profile' },
  },
  {
    path: '/tabs',
    component: TabPage,
    meta: {requiresAuth: true},
    children: [
      {
        path: '',
        redirect: { name: 'profile' },
      },
      {
        path: 'profile',
        name: 'profile',
        meta: { title: "Mon Profil" },
        component: () => import('@/views/ProfilePage.vue'),
      },
      {
        path: 'colis',
        name: 'colis',
        meta: { title: 'Mes colis' },
        component: () => import('@/views/ListPage.vue'),
      },
      {
        path: 'saisie',
        name: 'new',
        meta: { title: 'Nouveau colis' },
        component: () => import('@/views/client/SaisiePage.vue'),
      },
    ]
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to, from) => {
  await authReady;
  const user = await AuthService.getCurrentUser();
  if(to.name !== 'auth') {
    if(to.meta.requiresAuth && !user) {
      return '/auth';
    }
  }
});

export default router;
