import { FirebaseFirestore } from '@capacitor-firebase/firestore';
import type { Colis } from '@/models/colis';

export interface AgentParcel extends Colis {
  id: string;
  path: string;
  senderId: string;
}

function parcelFromSnapshot(
  snapshot: { id: string; path: string; data: Record<string, unknown> | null },
  allowedStatuses: string[],
): AgentParcel | null {
  const pathParts = snapshot.path.split('/');
  const data = snapshot.data;
  if (!data || pathParts.length !== 4 || pathParts[0] !== 'users' || pathParts[2] !== 'colis') return null;
  if (!allowedStatuses.includes(String(data.status))) return null;
  if (data.status === 'Enregistre' && data.depositedBy) return null;
  return {
    ...data,
    id: snapshot.id,
    path: snapshot.path,
    senderId: pathParts[1],
  } as unknown as AgentParcel;
}

async function listByOwner(allowedStatuses: string[]): Promise<AgentParcel[]> {
  const { snapshots: users } = await FirebaseFirestore.getCollection({ reference: 'users' });
  const userIds = users
    .map((user) => user.id)
    .filter((userId): userId is string => Boolean(userId));
  const parcels: AgentParcel[] = [];

  // Keep reads bounded instead of launching a request for every account at once.
  for (let start = 0; start < userIds.length; start += 10) {
    const owners = userIds.slice(start, start + 10);
    const collections = await Promise.all(owners.map(async (userId) => {
      const { snapshots } = await FirebaseFirestore.getCollection({
        reference: `users/${userId}/colis`,
      });
      return snapshots;
    }));
    for (const collection of collections) {
      for (const snapshot of collection) {
        const parcel = parcelFromSnapshot(snapshot, allowedStatuses);
        if (parcel) parcels.push(parcel);
      }
    }
  }
  return parcels.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export const agentColisService = {
  async listStatuses(allowedStatuses: string[]): Promise<AgentParcel[]> {
    try {
      const { snapshots } = await FirebaseFirestore.getCollectionGroup({ reference: 'colis' });
      return snapshots
        .map((snapshot) => parcelFromSnapshot(snapshot, allowedStatuses))
        .filter((parcel): parcel is AgentParcel => parcel !== null)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (groupQueryError) {
      try {
        return await listByOwner(allowedStatuses);
      } catch {
        throw groupQueryError;
      }
    }
  },

  listPending(): Promise<AgentParcel[]> {
    return this.listStatuses(['Enregistre']);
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
