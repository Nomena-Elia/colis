import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

setGlobalOptions({ maxInstances: 10 });

initializeApp();
const db = getFirestore();
const messaging = getMessaging();

export interface Notification {
    targetUserId: string;
    title: string;
    body: string;
    data?: Record<string, string>;
}

export function isNotification(x: unknown): x is Notification {
    if (x === null || typeof x !== 'object') return false;
    const obj = x as Record<string, unknown>;

    if (typeof obj.targetUserId !== 'string' || obj.targetUserId.trim() === '') return false;
    if (typeof obj.title !== 'string') return false;
    if (typeof obj.body !== 'string') return false;

    if (obj.data !== undefined) {
        if (typeof obj.data !== 'object' || obj.data === null || Array.isArray(obj.data)) {
            return false;
        }
        for (const val of Object.values(obj.data as Record<string, unknown>)) {
            if (typeof val !== 'string') return false;
        }
    }

    return true;
}

export const sendPushNotification = onDocumentCreated(
    'notification_requests/{requestId}',
    async (event) => {
        const snap = event.data;
        if (!snap) return;

        const raw = snap.data();
        if (!isNotification(raw)) {
            await snap.ref.update({
                status: 'error',
                error: 'invalid_notification_payload',
            });
            return;
        }

        const userRef = db.collection('users').doc(raw.targetUserId);
        const userSnap = await userRef.get();
        const pushToken = userSnap.data()?.pushToken as string | undefined;

        if (!pushToken) {
            await snap.ref.update({
                status: 'skipped',
                error: 'missing_pushToken',
            });
            return;
        }

        try {
            const messageId = await messaging.send({
                token: pushToken,
                notification: {
                    title: raw.title,
                    body: raw.body,
                },
                data: raw.data ?? {},
                android: {
                    priority: 'high',
                    notification: {
                        channelId: 'default',
                        sound: 'default',
                    },
                },
                apns: {
                    payload: {
                        aps: {
                            sound: 'default',
                        },
                    },
                },
            });

            await snap.ref.update({
                status: 'sent',
                messageId,
                sentAt: FieldValue.serverTimestamp(),
            });
        } catch (err: unknown) {
            const code =
                typeof err === 'object' && err !== null && 'code' in err
                    ? String((err as { code?: unknown }).code)
                    : 'unknown_error';

            if (
                code === 'messaging/registration-token-not-registered' ||
                code === 'messaging/invalid-registration-token'
            ) {
                await userRef.update({ pushToken: FieldValue.delete() });
            }

            await snap.ref.update({
                status: 'error',
                error: code,
            });
        }
    }
);