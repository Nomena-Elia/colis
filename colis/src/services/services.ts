// import { db } from "@/main";
import { estColis, estListeColis } from "@/composables/useColis";
import { Colis, CreateColis } from "@/types/interfaces";
import { generateTrackingNumber } from "@/utils/utils";
import { FirebaseFirestore } from "@capacitor-firebase/firestore";
// import { addDoc, collection, serverTimestamp } from "firebase/firestore";

class OperationError extends Error {
    constructor(
        message: string,
        public status: number,
        public details: Record<string, string> = {},
    ) {
        super(message);
    }
}

export const services = {
    async createColis(senderId: string, data: unknown): Promise<Colis> {
        if (!estColis(data)) {
            throw new OperationError("Donnees invalides.", 400);
        }
        const trackingNumber = generateTrackingNumber();
        const now = new Date().toISOString();
        const collectionPath = `users/${senderId}/colis`;

        const payload: Colis = {
            ...data,
            trackingNumber,
            createdAt: now,
            updatedAt: now,
            status: 'Depose',
        };

        const { reference } = await FirebaseFirestore.addDocument({
            reference: collectionPath,
            data: payload,
        });

        return {
            ...payload,
            id: reference?.id ?? '',
        };
    },

    async getColis(userId: string): Promise<Colis[] | null> {
        const { snapshots } = await FirebaseFirestore.getCollection({
            reference: `users/${userId}/colis`,
            queryConstraints: [
                { type: 'orderBy', fieldPath: 'createdAt', directionStr: 'desc' }
            ]
        });
        const items = snapshots.map((snap) => ({
            id: snap.id,
            ...snap.data
        }));
        if(estListeColis(items)) {
            return items;
        }
        return null;
    }
};