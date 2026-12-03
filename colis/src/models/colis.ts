export type ColisStatus = "Enregistre" | "Depose" | "Livre";

export interface Colis {
    id?: string;
    trackingNumber: string;
    description: string;
    weight: number;
    status: ColisStatus;
    recipientId: string;
    fragile?: boolean;
    photoCount?: number;
    createdAt: string;
    updatedAt: string;
    depositedAt?: string;
    depositedBy?: string;
    deliveryProofPath?: string;
    deliveryProofContentType?: string;
    deliveryProofSize?: number;
    deliveryConfirmedAt?: string;
    deliveryConfirmedBy?: string;
}

export interface CreateColis {
    description: string;
    weight: number | null;
    recipientId: string | null;
    fragile: boolean;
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

export function colisValid(x: CreateColis): Record<string, string> {
    const ret: Record<string, string> = {};
    if(x.description === '') {
        ret["description"] = 'Description requise';
    }
    if(x.weight === null || x.weight <= 0 ) {
        ret["weight"] = "Le poids est requis et doit etre > 0";
    }
    if(x.recipientId === null || x.recipientId === '') {
        ret["recipientId"] = "Le destinataire est requis";
    }
    return ret;
}
