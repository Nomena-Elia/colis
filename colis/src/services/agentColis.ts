import { FirebaseFirestore } from '@capacitor-firebase/firestore';
import type { Colis } from '@/models/colis';

export interface AgentParcel extends Colis {
  id: string;
  path: string;
  senderId: string;
}

export const agentColisService = {
  async findPending(query: string): Promise<AgentParcel[]> {
    const normalizedQuery = query.trim().toLocaleLowerCase('fr-FR');
    if (!normalizedQuery) return [];

    const { snapshots } = await FirebaseFirestore.getCollectionGroup({ reference: 'colis' });
    return snapshots.flatMap((snapshot) => {
      const data = snapshot.data;
      const pathParts = snapshot.path.split('/');
      if (!data || pathParts.length !== 4 || pathParts[0] !== 'users' || pathParts[2] !== 'colis') return [];
      if (data.status !== 'Enregistre' || data.depositedBy) return [];

      const parcel = data as unknown as Colis;
      const matches = snapshot.id.toLocaleLowerCase('fr-FR').includes(normalizedQuery)
        || parcel.trackingNumber?.toLocaleLowerCase('fr-FR').includes(normalizedQuery);
      if (!matches) return [];

      return [{ ...parcel, id: snapshot.id, path: snapshot.path, senderId: pathParts[1] }];
    });
  },

  async confirmDeposit(parcelPath: string, agentId: string): Promise<void> {
    const { snapshot } = await FirebaseFirestore.getDocument({ reference: parcelPath });
    const parcel = snapshot.data as Partial<Colis> | null;
    if (!parcel || parcel.status !== 'Enregistre' || parcel.depositedBy) {
      throw new Error('Ce colis a déjà été pris en charge ou n’est plus disponible. Relancez la recherche.');
    }

    const now = new Date().toISOString();
    await FirebaseFirestore.updateDocument({
      reference: parcelPath,
      data: {
        status: 'Depose',
        depositedAt: now,
        depositedBy: agentId,
        updatedAt: now,
      },
    });
  },
};
