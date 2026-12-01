import { db } from "@/main";
import { Colis, CreateColis } from "@/types/interfaces";
import { generateTrackingNumber } from "@/utils/utils";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export const api = {
    async createColis(data: CreateColis): Promise<Colis> {
        const trackingNumber = generateTrackingNumber();
        const colisRef = collection(db, "users", data.senderId, "colis");
        const colis: Colis = {
            ...data,
            trackingNumber,
            createdAt: new Date(),
            updatedAt: new Date(),
            status: "Depose"
        };
        const docRef = await addDoc(colisRef, colis);
        colis.id = docRef.id;
        return colis;
    }
};