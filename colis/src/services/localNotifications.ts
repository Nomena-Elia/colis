import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { FirebaseFirestore } from '@capacitor-firebase/firestore';

import { isNotification } from '@/models/notification';

function notificationId(documentId: string): number {
  let hash = 0;
  for (const character of documentId) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return hash & 0x7fffffff || 1;
}

export async function watchLocalNotifications(userId: string): Promise<() => Promise<void>> {
  if (!Capacitor.isNativePlatform()) {
    console.warn('Les notifications locales ne sont disponibles que sur les plateformes mobiles.');
    return async () => {};
  }

  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== 'granted') {
    console.warn('Permission refusée pour les notifications locales.');
    return async () => {};
  }

  const knownIds = new Set<string>();
  let isInitialSnapshot = true;
  const callbackId = await FirebaseFirestore.addCollectionSnapshotListener(
    { reference: `users/${userId}/notifications` },
    (event, error) => {
      if (error) {
        console.error('Erreur lors de l’écoute des notifications Firestore :', error);
        return;
      }
      if (!event) {
        console.error('Événement Firestore vide pendant l’écoute des notifications.');
        return;
      }

      const newNotifications = event.snapshots.filter((snapshot) => !knownIds.has(snapshot.id));
      for (const snapshot of event.snapshots) {
        knownIds.add(snapshot.id);
      }

      if (isInitialSnapshot) {
        isInitialSnapshot = false;
        return;
      }

      for (const snapshot of newNotifications) {
        const notification = snapshot.data;
        if (!isNotification(notification) || notification.targetUserId !== userId) {
          console.error(`Notification Firestore invalide : ${snapshot.id}`);
          continue;
        }

        void LocalNotifications.schedule({
          notifications: [
            {
              id: notificationId(snapshot.id),
              title: notification.title,
              body: notification.body,
              schedule: { at: new Date(Date.now() + 1000) },
              sound: 'default',
              extra: notification.data ?? {},
            },
          ],
        }).catch((scheduleError: unknown) => {
          console.error(`Impossible d’afficher la notification locale ${snapshot.id} :`, scheduleError);
        });
      }
    },
  );

  return async () => {
    await FirebaseFirestore.removeSnapshotListener({ callbackId });
  };
}
