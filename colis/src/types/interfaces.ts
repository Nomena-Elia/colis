import { FieldValue } from "@capacitor-firebase/firestore";

export type ColisStatus = "Livre" | "Depose" | "En cours de transport";

export type UserRole = "Agent" | "Client";

export interface User {
    id: string;
    name?: string;
    email: string;
    phone?: string;
    role: UserRole;
    createdAt: Date;
}

export interface Colis {
    id?: string;
    trackingNumber: string;
    description: string;
    weight: number;
    status: ColisStatus;
    recipientId: string;
    createdAt: string;
    updatedAt: string;
}

export interface UserColis extends User {
    colis: Colis[];
}

export interface CreateColis {
    description: string;
    weight: number;
    recipientId: string;
}