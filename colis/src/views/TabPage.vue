<template>
  <ion-page>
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

        <ion-tab-button tab="receptions" href="/tabs/receptions">
          <ion-icon :icon="checkmarkDoneOutline" />
          <ion-label>Réceptions</ion-label>
        </ion-tab-button>

        <ion-tab-button v-if="isAgent" tab="agent" href="/tabs/agent/depot">
          <ion-icon :icon="cubeOutline" />
          <ion-label>Dépôt</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
    <NotificationComponent :notification="incomingNotification" @dismiss="incomingNotification = null" />
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/vue';
import { addCircleOutline, checkmarkDoneOutline, cubeOutline, notificationsOutline, personOutline } from 'ionicons/icons';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { PushNotificationSchema } from '@capacitor/push-notifications';
import { notificationDeliveryMode } from '@/config/notifications';
import { AuthService } from '@/services/auth';
import { watchLocalNotifications } from '@/services/localNotifications';
import { userServices } from '@/services/userServices';
import { usePushNotifications } from '@/composables/useNotifications';
import NotificationComponent from '@/components/NotificationComponent.vue';

const isAgent = ref(false);
const incomingNotification = ref<PushNotificationSchema | null>(null);
let stopWatchingLocalNotifications: (() => Promise<void>) | undefined;
const { initPush } = usePushNotifications();
onMounted(async () => {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    const profile = await userServices.getUserProfile(user.uid);
    isAgent.value = profile?.role === 'Agent';
    if (notificationDeliveryMode === 'local') {
      stopWatchingLocalNotifications = await watchLocalNotifications(user.uid);
    } else {
      await initPush(user.uid, (notification) => {
        incomingNotification.value = notification;
      });
    }
  } catch (error) {
    console.error('Impossible d’initialiser les notifications :', error);
  }
});

onBeforeUnmount(() => {
  if (stopWatchingLocalNotifications) {
    void stopWatchingLocalNotifications().catch((error: unknown) => {
      console.error('Impossible d’arrêter l’écoute des notifications locales :', error);
    });
  }
});
</script>
