export type ColisStatus = "Livre" | "Depose" | "En cours de transport";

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

export interface CreateColis {
    description: string;
    weight: number;
    recipientId: string;
}

export function estColis(x: unknown): x is Colis {
    return x !== null && typeof x === 'object' 
    && 'recipientId' in x && typeof x.recipientId === 'string'
}

export function estListeColis(x: unknown): x is Colis[] {
    if(x === null || !Array.isArray(x)) {
        return false;
    }
    const filtered = x.filter((el) => estColis(el));
    return x.length === filtered.length;
}