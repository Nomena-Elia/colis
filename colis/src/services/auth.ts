import { FirebaseAuthentication, User } from '@capacitor-firebase/authentication';

export const AuthService = {
    async signIn<T extends {email: string, password: string}>(data: T): Promise<User | null> {
        const result = await FirebaseAuthentication.createUserWithEmailAndPassword({
            email: data.email,
            password: data.password,
        });
        const user = result.user;
        if(user) {
            await FirebaseAuthentication.sendEmailVerification();
        }
        return user;
    },

    async loginEmail<T extends {email: string, password: string}>(data: T): Promise<User | null> {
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