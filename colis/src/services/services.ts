import { FirebaseFirestore } from '@capacitor-firebase/firestore';

import { colisValid, estColis, type Colis, type CreateColis } from '@/models/colis';
import { prepareDeliveryProof, type DeliveryProof } from '@/services/deliveryProof';
import { generateTrackingNumber } from '@/utils/utils';

export const MAX_COLIS_PHOTOS = 8;

export class OperationError extends Error {
  constructor(
    message: string,
    public status: number,
    public details: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const services = {
  async createColis(senderId: string, data: CreateColis, photos: File[] = []): Promise<Colis> {
    const check = colisValid(data);
    if (Object.keys(check).length !== 0) {
      throw new OperationError('Données invalides.', 400, check);
    }
    if (photos.length > MAX_COLIS_PHOTOS) {
      throw new OperationError(`Vous pouvez joindre au maximum ${MAX_COLIS_PHOTOS} photos.`, 400);
    }

    const recipientId = data.recipientId;
    const weight = data.weight;
    if (recipientId === null || weight === null) {
      throw new OperationError('Données invalides.', 400);
    }

    const preparedPhotos: DeliveryProof[] = [];
    try {
      for (const photo of photos) {
        preparedPhotos.push(await prepareDeliveryProof(photo));
      }
    } catch (error) {
      throw new OperationError(error instanceof Error ? error.message : 'Impossible de préparer les photos.', 400);
    }

    const trackingNumber = generateTrackingNumber();
    const now = new Date().toISOString();
    const collectionPath = `users/${senderId}/colis`;
    const documentId = crypto.randomUUID();
    const parcelPath = `${collectionPath}/${documentId}`;

    const payload: Colis = {
      description: data.description,
      weight,
      recipientId,
      fragile: data.fragile,
      photoCount: preparedPhotos.length,
      trackingNumber,
      createdAt: now,
      updatedAt: now,
      status: 'Enregistre',
    };

    await FirebaseFirestore.writeBatch({
      operations: [
        { type: 'set', reference: parcelPath, data: payload },
        ...preparedPhotos.map((photo, order) => ({
          type: 'set' as const,
          reference: `${parcelPath}/photos/${crypto.randomUUID()}`,
          data: {
            imageData: photo.imageData,
            contentType: photo.contentType,
            size: photo.size,
            order,
            createdAt: now,
          },
        })),
      ],
    });

    return {
      ...payload,
      id: documentId,
    };
  },

  async getColis(userId: string): Promise<Colis[] | null> {
    const { snapshots } = await FirebaseFirestore.getCollection({
      reference: `users/${userId}/colis`,
      queryConstraints: [{ type: 'orderBy', fieldPath: 'createdAt', directionStr: 'desc' }],
    });
    const items: unknown[] = snapshots.map((snap) => ({
      id: snap.id,
      ...snap.data,
    }));
    // Ignore malformed legacy documents individually so one bad record does
    // not hide every valid parcel belonging to the user.
    return items.filter(estColis);
  },

  async getColisById(userId: string, parcelId: string): Promise<Colis | null> {
    const { snapshot } = await FirebaseFirestore.getDocument({
      reference: `users/${userId}/colis/${parcelId}`,
    });
    if (!snapshot.data || !estColis(snapshot.data)) return null;
    return { ...snapshot.data, id: snapshot.id };
  },
};
