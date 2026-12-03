import { FirebaseFirestore } from '@capacitor-firebase/firestore';

export interface ParcelPhoto {
  id: string;
  imageData: string;
  order: number;
  createdAt: string;
}

export async function listParcelPhotos(parcelPath: string): Promise<ParcelPhoto[]> {
  const { snapshots } = await FirebaseFirestore.getCollection({
    reference: `${parcelPath}/photos`,
  });

  return snapshots
    .flatMap((snapshot) => {
      const data = snapshot.data;
      if (
        !data ||
        typeof data.imageData !== 'string' ||
        data.contentType !== 'image/jpeg' ||
        typeof data.order !== 'number' ||
        typeof data.createdAt !== 'string'
      ) {
        return [];
      }
      return [{ id: snapshot.id, imageData: data.imageData, order: data.order, createdAt: data.createdAt }];
    })
    .sort((first, second) => first.order - second.order);
}
