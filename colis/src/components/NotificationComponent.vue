<template>
  <ion-toast
    :is-open="notification !== null"
    :header="notification?.title || 'Nouvelle notification'"
    :message="notification?.body || 'Vous avez reçu une notification.'"
    :duration="5000"
    position="top"
    @did-dismiss="$emit('dismiss')"
  />
</template>

<script setup lang="ts">
import { IonToast } from '@ionic/vue';
import type { PushNotificationSchema } from '@capacitor/push-notifications';

defineProps<{
  notification: PushNotificationSchema | null;
}>();

defineEmits<{
  dismiss: [];
}>();
</script>
