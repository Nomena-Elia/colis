<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
  IonText,
} from '@ionic/vue';
import {
  calendarOutline,
  callOutline,
  logOutOutline,
  mailOutline,
  personOutline,
  refreshOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import type { UserProfile } from '@/models/user';
import { AuthService } from '@/services/auth';
import { userServices } from '@/services/userServices';
import Header from '@/components/Header.vue';

const router = useRouter();
const profile = ref<UserProfile | null>(null);
const isLoading = ref(true);
const isLoggingOut = ref(false);
const errorMessage = ref('');

const initials = computed(() => {
  const label = profile.value?.name?.trim() || profile.value?.email || 'U';
  return label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('fr-FR') ?? '')
    .join('');
});

const formattedCreatedAt = computed(() => {
  const createdAt = profile.value?.createdAt;
  if (!createdAt) return null;

  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(date);
});

const loadProfile = async () => {
  isLoading.value = true;
  errorMessage.value = '';

  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      await router.replace('/auth');
      return;
    }

    profile.value = await userServices.getUserProfile(user.uid);
    if (!profile.value) {
      profile.value = await userServices.createUserProfile(user.uid);
    }

    if (!profile.value) {
      errorMessage.value = 'Le profil ne peut pas être chargé pour ce compte.';
    }
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Une erreur est survenue pendant le chargement du profil.';
  } finally {
    isLoading.value = false;
  }
};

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

onMounted(loadProfile);
</script>

<template>
  <ion-page>
    <Header />
    <ion-content class="profile-content ion-padding">
      <div class="profile-wrapper">
        <div v-if="isLoading" class="loading-state" role="status">
          <ion-spinner name="crescent" />
          <p>Chargement du profil…</p>
        </div>

        <div v-else-if="errorMessage" class="error-state" role="alert">
          <ion-text color="danger">
            <p>{{ errorMessage }}</p>
          </ion-text>
          <ion-button fill="outline" @click="loadProfile">
            <ion-icon slot="start" :icon="refreshOutline" />
            Réessayer
          </ion-button>
        </div>

        <template v-else-if="profile">
          <section class="profile-intro">
            <div class="profile-avatar" aria-hidden="true">{{ initials }}</div>
            <h1>{{ profile.name || 'Mon compte' }}</h1>
            <p>{{ profile.email }}</p>
          </section>

          <ion-card class="details-card">
            <ion-card-content>
              <h2>Informations personnelles</h2>

              <div class="profile-detail">
                <ion-icon :icon="personOutline" aria-hidden="true" />
                <div>
                  <span>Nom</span>
                  <strong>{{ profile.name || 'Non renseigné' }}</strong>
                </div>
              </div>

              <div class="profile-detail">
                <ion-icon :icon="mailOutline" aria-hidden="true" />
                <div>
                  <span>Adresse e-mail</span>
                  <strong>{{ profile.email }}</strong>
                </div>
              </div>

              <div class="profile-detail">
                <ion-icon :icon="callOutline" aria-hidden="true" />
                <div>
                  <span>Téléphone</span>
                  <strong>{{ profile.phone || 'Non renseigné' }}</strong>
                </div>
              </div>

              <div class="profile-detail">
                <ion-icon :icon="shieldCheckmarkOutline" aria-hidden="true" />
                <div>
                  <span>Type de compte</span>
                  <strong>{{ profile.role || 'Non renseigné' }}</strong>
                </div>
              </div>

              <div v-if="formattedCreatedAt" class="profile-detail">
                <ion-icon :icon="calendarOutline" aria-hidden="true" />
                <div>
                  <span>Membre depuis</span>
                  <strong>{{ formattedCreatedAt }}</strong>
                </div>
              </div>
            </ion-card-content>
          </ion-card>

          <ion-button
            expand="block"
            fill="outline"
            class="logout-button"
            :disabled="isLoggingOut"
            @click="logout"
          >
            <ion-icon slot="start" :icon="logOutOutline" />
            {{ isLoggingOut ? 'Déconnexion…' : 'Se déconnecter' }}
          </ion-button>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.profile-header ion-toolbar {
  --background: #10111a;
  --color: #f4f1ff;
}

.profile-content {
  --background:
    radial-gradient(circle at 50% 0, rgba(139, 92, 246, 0.18), transparent 38%),
    #0b0c12;
  --color: #f4f1ff;
}

.profile-wrapper {
  width: 100%;
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  padding: 24px 0;
}

.profile-intro {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 12px 0 28px;
  text-align: center;
}

.profile-avatar {
  display: grid;
  width: 92px;
  height: 92px;
  place-items: center;
  border: 1px solid rgba(196, 181, 253, 0.4);
  border-radius: 50%;
  background: linear-gradient(145deg, #8b5cf6, #4c1d95);
  color: #fff;
  font-size: 1.8rem;
  font-weight: 700;
}

.profile-intro h1 {
  margin: 18px 0 6px;
  font-size: 1.5rem;
  font-weight: 700;
}

.profile-intro p {
  margin: 0;
  color: #aaa7bb;
  overflow-wrap: anywhere;
}

.details-card {
  margin: 0;
  border: 1px solid rgba(177, 156, 217, 0.18);
  border-radius: 18px;
  background: rgba(24, 24, 37, 0.86);
  box-shadow: none;
  color: #f4f1ff;
}

.details-card h2 {
  margin: 2px 0 22px;
  font-size: 1.05rem;
}

.profile-detail {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 0;
  border-top: 1px solid rgba(177, 156, 217, 0.12);
}

.profile-detail > ion-icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: #c4b5fd;
  font-size: 1.2rem;
}

.profile-detail div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
}

.profile-detail span {
  color: #aaa7bb;
  font-size: 0.82rem;
}

.profile-detail strong {
  overflow-wrap: anywhere;
  font-size: 0.95rem;
  font-weight: 500;
}

.logout-button {
  margin-top: 20px;
  --border-color: rgba(196, 181, 253, 0.48);
  --color: #d7ccff;
}

.loading-state,
.error-state {
  display: flex;
  min-height: 40vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  text-align: center;
}

.loading-state ion-spinner {
  color: #c4b5fd;
}
</style>
