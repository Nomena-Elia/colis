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
    createdAt: Date;
    updatedAt: Date;
}

export interface UserColis extends User {
    colis: Colis[];
}

export interface CreateColis {
    senderId: string;
    description: string;
    weight: number;
    recipientId: string;
}