import router from '@/router';
import '@/firebase';
import { FirebaseAuthentication, User } from '@capacitor-firebase/authentication';
import { read } from './storage';

export const AuthService = {
    async signIn<T extends { email: string, password: string }>(data: T): Promise<User | null> {
        const result = await FirebaseAuthentication.createUserWithEmailAndPassword({
            email: data.email,
            password: data.password,
        });
        const user = result.user;
        if (user) {
            await FirebaseAuthentication.sendEmailVerification();
        }
        return user;
    },

    async loginEmail<T extends { email: string, password: string }>(data: T): Promise<User | null> {
        const result = await FirebaseAuthentication.signInWithEmailAndPassword({
            email: data.email,
            password: data.password
        });
        const user = result.user;
        return user;
    },

    async loginGoogle(): Promise<User | null> {
        const result = await FirebaseAuthentication.signInWithGoogle();
        const user = result.user;

        return user;
    },

    async loginFacebook(): Promise<User | null> {
        const result = await FirebaseAuthentication.signInWithFacebook();
        return result.user;
    },

    async getCurrentUser(): Promise<User | null> {
        const { user } = await FirebaseAuthentication.getCurrentUser();
        return user;
    },

    async logout(): Promise<void> {
        await FirebaseAuthentication.signOut();
    },

    async emailVerified(): Promise<Boolean> {
        await FirebaseAuthentication.reload();
        const current = await this.getCurrentUser();
        return current?.emailVerified ?? false;
    }

};

let currentUser: User | null = null;
let authReadyResolve: (() => void) | null = null;

export const authReady = new Promise<void>((resolve) => {
    authReadyResolve = resolve;
});

let isFirstEvent = true;

export async function initAuthListener(onChange?: (user: User | null) => void) {
    await FirebaseAuthentication.removeAllListeners();

    await FirebaseAuthentication.addListener('authStateChange', (change) => {
        currentUser = change.user ?? null;
        onChange?.(currentUser);

        if (isFirstEvent) {
            isFirstEvent = false;
            authReadyResolve?.();
        }
    });
}

export async function getRestoredUser(): Promise<User | null> {
    await authReady;
    const { user } = await FirebaseAuthentication.getCurrentUser();
    return user ?? currentUser;
}
