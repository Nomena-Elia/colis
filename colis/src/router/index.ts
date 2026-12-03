import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import AuthPage from '../views/AuthPage.vue';

import { authReady, AuthService } from '@/services/auth.js';
import { userServices } from '@/services/userServices';
import TabPage from '@/views/TabPage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: { name: 'colis' },
  },
  {
    path: '/auth',
    name: 'auth',
    component: AuthPage,
  },
  {
    path: '/home',
    redirect: { name: 'colis' },
  },
  {
    path: '/tabs',
    component: TabPage,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: { name: 'colis' },
      },
      {
        path: 'profile',
        name: 'profile',
        meta: { title: 'Mon Profil' },
        component: () => import('@/views/ProfilePage.vue'),
      },
      {
        path: 'colis',
        name: 'colis',
        meta: { title: 'Accueil' },
        component: () => import('@/views/ListPage.vue'),
      },
      {
        path: 'colis/:id',
        name: 'colis-detail',
        meta: { title: 'Fiche du colis' },
        component: () => import('@/views/ColisDetailPage.vue'),
      },
      {
        path: 'saisie',
        name: 'new',
        meta: { title: 'Nouveau colis' },
        component: () => import('@/views/client/SaisiePage.vue'),
      },
      {
        path: 'notifications',
        name: 'notifications',
        meta: { title: 'Notifications' },
        component: () => import('@/views/NotificationPage.vue'),
      },
      {
        path: 'receptions',
        name: 'receptions',
        meta: { title: 'Mes réceptions' },
        component: () => import('@/views/agent/LivraisonPage.vue'),
      },
      {
        path: 'agent/depot',
        name: 'agent-depot',
        meta: { title: 'Dépôt agent', requiresAgent: true },
        component: () => import('@/views/agent/DepotPage.vue'),
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to, _from) => {
  await authReady;
  const user = await AuthService.getCurrentUser();
  if (to.name !== 'auth') {
    if (to.meta.requiresAuth && !user) {
      return '/auth';
    }
    if (to.meta.requiresAgent && user) {
      const profile = await userServices.getUserProfile(user.uid);
      if (profile?.role !== 'Agent') return '/tabs/colis';
    }
  }
});

export default router;
