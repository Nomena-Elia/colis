<template>
    <ion-header class="profile-header">
        <ion-toolbar>
            <ion-title>{{ route.meta.title }}</ion-title>
            <ion-button slot="end" fill="clear" aria-label="Se déconnecter" :disabled="isLoggingOut" @click="logout">
                <ion-icon :icon="logOutOutline" />
            </ion-button>
        </ion-toolbar>
    </ion-header>
</template>

<script setup lang="ts">
import { AuthService } from '@/services/auth';
import { IonHeader, IonToolbar, IonTitle, IonButton, IonIcon } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { ref } from 'vue';
// import { ref } from 'process';
import { useRoute, useRouter } from 'vue-router';
const route = useRoute();
const router = useRouter();
const errorMessage = ref('');
const isLoggingOut = ref(false);
const logout = async () => {
    isLoggingOut.value = true;
    errorMessage.value = '';

    try {
        await AuthService.logout();
        await router.replace('/auth');
    } catch (error) {
        errorMessage.value =
            error instanceof Error
                ? error.message
                : 'La déconnexion a échoué. Veuillez réessayer.';
    } finally {
        isLoggingOut.value = false;
    }
};
</script>
<style lang="css" scoped>
.profile-header ion-toolbar {
    --background: #10111a;
    --color: #f4f1ff;
}
</style>