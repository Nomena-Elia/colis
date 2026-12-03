import { FirebaseFirestore } from '@capacitor-firebase/firestore';
import type { Colis } from '@/models/colis';
import {
  deleteDeliveryProof,
  saveDeliveryProof,
  type DeliveryProof,
} from '@/services/deliveryProof';

export interface ReceivedParcel extends Colis {
  id: string;
  path: string;
  senderId: string;
}

function parcelFromSnapshot(
  snapshot: { id: string; path: string; data: Record<string, unknown> | null },
  recipientId: string,
): ReceivedParcel | null {
  const parts = snapshot.path.split('/');
  const data = snapshot.data;
  if (!data || parts.length !== 4 || parts[0] !== 'users' || parts[2] !== 'colis') return null;
  if (data.recipientId !== recipientId) return null;
  if (!['Depose', 'Livre'].includes(String(data.status))) return null;
  return { ...data, id: snapshot.id, path: snapshot.path, senderId: parts[1] } as unknown as ReceivedParcel;
}

async function listBySender(recipientId: string): Promise<ReceivedParcel[]> {
  const { snapshots: users } = await FirebaseFirestore.getCollection({ reference: 'users' });
  const senderIds = users
    .map((user) => user.id)
    .filter((userId): userId is string => Boolean(userId));
  const parcels: ReceivedParcel[] = [];

  for (let start = 0; start < senderIds.length; start += 10) {
    const senders = senderIds.slice(start, start + 10);
    const collections = await Promise.all(senders.map(async (senderId) => {
      const { snapshots } = await FirebaseFirestore.getCollection({
        reference: `users/${senderId}/colis`,
        compositeFilter: {
          type: 'and',
          queryConstraints: [{ type: 'where', fieldPath: 'recipientId', opStr: '==', value: recipientId }],
        },
      });
      return snapshots;
    }));
    for (const collection of collections) {
      for (const snapshot of collection) {
        const parcel = parcelFromSnapshot(snapshot, recipientId);
        if (parcel) parcels.push(parcel);
      }
    }
  }
  return parcels.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export const recipientColisService = {
  async listForRecipient(recipientId: string): Promise<ReceivedParcel[]> {
    try {
      const { snapshots } = await FirebaseFirestore.getCollectionGroup({
        reference: 'colis',
        compositeFilter: {
          type: 'and',
          queryConstraints: [{ type: 'where', fieldPath: 'recipientId', opStr: '==', value: recipientId }],
        },
      });
      return snapshots
        .map((snapshot) => parcelFromSnapshot(snapshot, recipientId))
        .filter((parcel): parcel is ReceivedParcel => parcel !== null)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (groupQueryError) {
      try {
        return await listBySender(recipientId);
      } catch {
        throw groupQueryError;
      }
    }
  },

  async confirmReceived(
    parcelPath: string,
    recipientId: string,
    proof: DeliveryProof,
  ): Promise<void> {
    const { snapshot } = await FirebaseFirestore.getDocument({ reference: parcelPath });
    const parcel = snapshot.data as Partial<Colis> | null;
    if (
      !parcel
      || parcel.recipientId !== recipientId
      || parcel.status !== 'Depose'
    ) {
      throw new Error('Ce colis ne peut pas être confirmé par ce compte. Actualisez la liste.');
    }

    const proofPath = `${parcelPath}/deliveryProofs/current`;
    await saveDeliveryProof(proofPath, proof);
    try {
      const now = new Date().toISOString();
      await FirebaseFirestore.updateDocument({
        reference: parcelPath,
        data: {
          status: 'Livre',
          deliveryConfirmedAt: now,
          deliveryConfirmedBy: recipientId,
          deliveryProofPath: proofPath,
          deliveryProofContentType: proof.contentType,
          deliveryProofSize: proof.size,
          updatedAt: now,
        },
      });
    } catch (error) {
      await deleteDeliveryProof(proofPath).catch(() => undefined);
      throw error;
    }
  },
};
