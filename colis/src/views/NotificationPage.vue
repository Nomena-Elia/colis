<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="refresh($event)">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="loading" class="state-box" role="status">
        <ion-spinner name="crescent" />
        <p>Chargement des notifications…</p>
      </div>
      <div v-else-if="errorMessage" class="state-box" role="alert">
        <p>{{ errorMessage }}</p>
        <ion-button @click="loadNotifications">Réessayer</ion-button>
      </div>
      <div v-else-if="notifications.length === 0" class="state-box">
        <ion-icon :icon="notificationsOutline" class="empty-icon" />
        <h2>Aucune notification</h2>
        <p>Les mises à jour de vos colis apparaîtront ici.</p>
      </div>
      <ion-list v-else>
        <ion-item
          v-for="notification in notifications"
          :key="notification.id"
          :button="!notification.isRead"
          :detail="!notification.isRead"
          @click="markAsRead(notification)"
        >
          <ion-label>
            <div class="notification-heading">
              <h2>{{ notification.title }}</h2>
              <ion-badge :color="notification.isRead ? 'medium' : 'primary'">
                {{ notification.isRead ? 'Lue' : 'Non lue' }}
              </ion-badge>
            </div>
            <p>{{ notification.body }}</p>
            <small>{{ formatDate(notification.createdAt) }}</small>
          </ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { notificationsOutline } from 'ionicons/icons';
import type { StoredNotification } from '@/models/notification';
import { AuthService } from '@/services/auth';
import { notificationsService } from '@/services/notifications';
import { getOperationErrorMessage } from '@/utils/errors';
import Header from '@/components/Header.vue';

const notifications = ref<StoredNotification[]>([]);
const loading = ref(true);
const errorMessage = ref('');
const currentUserId = ref('');

async function loadNotifications() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      notifications.value = [];
      errorMessage.value = 'Votre session a expiré. Connectez-vous à nouveau.';
      return;
    }

    currentUserId.value = user.uid;
    console.log(user.uid);
    notifications.value = await notificationsService.list(user.uid);
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de charger vos notifications pour le moment.');
  } finally {
    loading.value = false;
  }
}

async function markAsRead(notification: StoredNotification) {
  if (notification.isRead || !currentUserId.value) return;

  try {
    await notificationsService.markAsRead(currentUserId.value, notification.id);
    notification.isRead = true;
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de marquer cette notification comme lue.');
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

async function refresh(event: CustomEvent) {
  try {
    await loadNotifications();
  } finally {
    (event.target as HTMLIonRefresherElement | null)?.complete();
  }
}

onIonViewWillEnter(loadNotifications);
</script>

<style scoped>
.state-box {
  display: flex;
  min-height: 45vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
}

.state-box h2,
.state-box p {
  margin: 0;
}

.empty-icon {
  color: var(--ion-color-medium);
  font-size: 48px;
}

.notification-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notification-heading h2 {
  white-space: normal;
}
</style>
