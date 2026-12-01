import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { FirebaseFirestore } from "@capacitor-firebase/firestore";

import { isUser, type UserProfile } from "@/models/user";

export const userServices = {
    async getRecipients(): Promise<UserProfile[]> {
        const { user } = await FirebaseAuthentication.getCurrentUser();
        if (!user) {
            return [];
        }

        const { snapshots } = await FirebaseFirestore.getCollection({
            reference: "users",
        });

        return snapshots
            .map((snapshot) => snapshot.data)
            .filter(isUser)
            .filter((profile) => profile.id !== user.uid);
    },

    async getUserProfile(userId: string): Promise<UserProfile | null> {
        const { snapshot } = await FirebaseFirestore.getDocument({
            reference: `users/${userId}`
        });
        const profile = snapshot.data;
        if (!profile || !isUser(profile)) {
            return null;
        }
        return profile;
    },

    async createUserProfile(uid: string): Promise<UserProfile | null> {
        const { user } = await FirebaseAuthentication.getCurrentUser();
        if (!user || user.uid !== uid || !user.email) {
            return null;
        }

        const profile: UserProfile = {
            id: uid,
            email: user.email,
            createdAt: new Date(),
            ...(user.displayName ? { name: user.displayName } : {}),
            ...(user.phoneNumber ? { phone: user.phoneNumber } : {}),
            role: "Client",
        };

        await FirebaseFirestore.setDocument({
            reference: `users/${uid}`,
            data: profile,
        });

        return profile;
    }
}