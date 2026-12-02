import { FirebaseFirestore } from '@capacitor-firebase/firestore';

import type { Notification, StoredNotification } from '@/models/notification';
import { isStoredNotification } from '@/models/notification';

export const notificationsService = {
  async create(payload: Notification, agentId: string): Promise<void> {
    await FirebaseFirestore.addDocument({
      reference: `users/${payload.targetUserId}/notifications`,
      data: {
        ...payload,
        createdBy: agentId,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    });
  },

  async list(userId: string): Promise<StoredNotification[]> {
    const { snapshots } = await FirebaseFirestore.getCollection({
      reference: `users/${userId}/notifications`,
      queryConstraints: [{ type: 'orderBy', fieldPath: 'createdAt', directionStr: 'desc' }],
    });

    return snapshots.flatMap((snapshot) => {
      if (!isStoredNotification(snapshot.data)) return [];
      return [{ ...snapshot.data, id: snapshot.id }];
    });
  },

  async markAsRead(userId: string, notificationId: string): Promise<void> {
    await FirebaseFirestore.updateDocument({
      reference: `users/${userId}/notifications/${notificationId}`,
      data: { isRead: true },
    });
  },
};
