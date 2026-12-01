import { Colis } from "./colis";

export type UserRole = "Agent" | "Client";

export interface UserProfile {
    id?: string;
    name?: string;
    email: string;
    phone?: string;
    role?: UserRole;
    createdAt?: Date;
}

export interface UserColis extends UserProfile {
    colis: Colis[];
}

export function isUser(x: unknown): x is UserProfile {
    return x !== null && typeof x === 'object' 
    && 'id' in x && typeof x.id === 'string'
    && 'email' in x && typeof x.email === 'string'; 
}

