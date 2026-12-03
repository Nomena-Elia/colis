import { Capacitor } from '@capacitor/core';
import { PushNotifications, type PushNotificationSchema } from '@capacitor/push-notifications';
import { FirebaseFirestore, type DocumentReference } from '@capacitor-firebase/firestore';
import { ref, type Ref } from 'vue';

import type { Notification } from '@/models/notification';

export function usePushNotifications(): {
  token: Ref<string | null>;
  registrationError: Ref<string | null>;
  initPush: (userId: string, onNotification: (notification: PushNotificationSchema) => void) => Promise<void>;
  enqueueNotification: (payload: Notification) => Promise<DocumentReference>;
} {
  const token = ref<string | null>(null);
  const registrationError = ref<string | null>(null);

  async function saveToken(userId: string, value: string) {
    await FirebaseFirestore.setDocument({
      reference: `users/${userId}`,
      data: {
        pushToken: value,
        platform: Capacitor.getPlatform(),
        updatedAt: Date.now(),
      },
      merge: true,
    });
  }

  async function initPush(userId: string, onNotification: (notification: PushNotificationSchema) => void) {
    if (Capacitor.getPlatform() === 'web') return;

    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return;

    await PushNotifications.addListener('registration', async (res) => {
      token.value = res.value;
      await saveToken(userId, res.value);
    });

    await PushNotifications.addListener('registrationError', (err) => {
      registrationError.value = JSON.stringify(err);
      console.error('Erreur inscription push :', err);
    });

    await PushNotifications.addListener('pushNotificationReceived', onNotification);

    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('Action push :', action.actionId, action.notification.data);
    });

    await PushNotifications.register();
  }

  async function enqueueNotification(payload: Notification) {
    const { reference } = await FirebaseFirestore.addDocument({
      reference: 'notification_requests',
      data: {
        ...payload,
        status: 'pending',
        createdAt: Date.now(),
      },
    });
    return reference;
  }

  return { token, registrationError, initPush, enqueueNotification };
}
