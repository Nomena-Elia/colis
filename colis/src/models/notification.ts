export interface Notification {
  targetUserId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface StoredNotification extends Notification {
  id: string;
  isRead: boolean;
  createdAt: string;
}

export function isNotification(x: unknown): x is Notification {
  return (
    x !== null &&
    typeof x === 'object' &&
    'targetUserId' in x &&
    typeof x.targetUserId === 'string' &&
    'title' in x &&
    typeof x.title === 'string' &&
    'body' in x &&
    typeof x.body === 'string'
  );
}

export function isStoredNotification(x: unknown): x is Omit<StoredNotification, 'id'> {
  return (
    isNotification(x) &&
    'isRead' in x &&
    typeof x.isRead === 'boolean' &&
    'createdAt' in x &&
    typeof x.createdAt === 'string'
  );
}
