<template>
  <ion-page>
    <!-- <Header/> -->
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="profile" href="/tabs/profile">
          <ion-icon :icon="personOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="colis" href="/tabs/colis">
          <ion-icon :icon="cubeOutline" />
          <ion-label>Accueil</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="new" href="/tabs/saisie">
          <ion-icon :icon="addCircleOutline" />
          <ion-label>Saisir colis</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="notifications" href="/tabs/notifications">
          <ion-icon :icon="notificationsOutline" />
          <ion-label>Notifications</ion-label>
        </ion-tab-button>

        <ion-tab-button v-if="isAgent" tab="agent" href="/tabs/agent/depot">
          <ion-icon :icon="cubeOutline" />
          <ion-label>Dépôt</ion-label>
        </ion-tab-button>

      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from '@ionic/vue';
import { addCircleOutline, cubeOutline, notificationsOutline, personOutline } from 'ionicons/icons';
import { onMounted, ref } from 'vue';
import { AuthService } from '@/services/auth';
import { userServices } from '@/services/userServices';
import { usePushNotifications } from '@/composables/useNotifications';

const isAgent = ref(false);
const { initPush } = usePushNotifications();
onMounted(async () => {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    const profile = await userServices.getUserProfile(user.uid);
    isAgent.value = profile?.role === 'Agent';
    await initPush(user.uid);
  } catch (error) {
    console.error('Impossible d’initialiser les notifications push :', error);
  }
});
</script>
