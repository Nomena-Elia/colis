// import { db } from "@/main";
import { Colis, colisValid, CreateColis, estColis } from "@/models/colis";
import { isUser, UserProfile } from "@/models/user";
import { generateTrackingNumber } from "@/utils/utils";
import { FirebaseFirestore } from "@capacitor-firebase/firestore";
// import { addDoc, collection, serverTimestamp } from "firebase/firestore";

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
    async createColis(senderId: string, data: unknown): Promise<Colis> {
        if (!estColis(data)) {
            throw new OperationError("Donnees invalides.", 400);
        }
        const check = colisValid(data);
        if(Object.keys(check).length !== 0) {
            throw new OperationError("Donnees invalides.", 400, check);
        }
        const trackingNumber = generateTrackingNumber();
        const now = new Date().toISOString();
        const collectionPath = `users/${senderId}/colis`;

        const payload: Colis = {
            ...data,
            trackingNumber,
            createdAt: now,
            updatedAt: now,
            status: 'Enregistre',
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
        const items: unknown[] = snapshots.map((snap) => ({
            id: snap.id,
            ...snap.data
        }));
        // Ignore malformed legacy documents individually so one bad record does
        // not hide every valid parcel belonging to the user.
        return items.filter(estColis);
    },
};
