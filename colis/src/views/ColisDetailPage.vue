<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <ion-button fill="clear" router-link="/tabs/colis">
        <ion-icon :icon="arrowBackOutline" slot="start" />
        Retour aux colis
      </ion-button>

      <div v-if="loading" class="state-box" role="status">
        <ion-spinner name="crescent" />
        <p>Chargement de la fiche…</p>
      </div>
      <div v-else-if="errorMessage" class="state-box" role="alert">
        <p>{{ errorMessage }}</p>
        <ion-button @click="loadParcel">Réessayer</ion-button>
      </div>
      <template v-else-if="parcel">
        <section class="parcel-heading">
          <div>
            <h1>Colis {{ parcel.trackingNumber || 'sans référence' }}</h1>
            <p>{{ parcel.description }}</p>
          </div>
          <ion-badge :color="statusColor(parcel.status)">{{ statusLabel(parcel.status) }}</ion-badge>
        </section>

        <ion-list inset>
          <ion-item>
            <ion-label>
              <h2>Destinataire</h2>
              <p>{{ recipientName }}</p>
            </ion-label>
          </ion-item>
          <ion-item>
            <ion-label>
              <h2>Poids</h2>
              <p>{{ parcel.weight }} kg</p>
            </ion-label>
          </ion-item>
          <ion-item>
            <ion-label>
              <h2>État du colis</h2>
              <p>{{ parcel.fragile ? 'Fragile' : 'Non fragile' }}</p>
            </ion-label>
            <ion-icon v-if="parcel.fragile" :icon="warningOutline" color="warning" slot="end" />
          </ion-item>
          <ion-item>
            <ion-label>
              <h2>Créé le</h2>
              <p>{{ formatDate(parcel.createdAt) }}</p>
            </ion-label>
          </ion-item>
          <ion-item v-if="parcel.depositedAt">
            <ion-label>
              <h2>Déposé le</h2>
              <p>{{ formatDate(parcel.depositedAt) }}</p>
            </ion-label>
          </ion-item>
          <ion-item v-if="parcel.deliveryConfirmedAt">
            <ion-label>
              <h2>Livré le</h2>
              <p>{{ formatDate(parcel.deliveryConfirmedAt) }}</p>
            </ion-label>
          </ion-item>
        </ion-list>

        <section class="gallery">
          <h2>Photos du colis</h2>
          <div v-if="photosLoading" class="state-box">
            <ion-spinner name="crescent" />
            <p>Chargement des photos…</p>
          </div>
          <p v-else-if="photosError" class="error-message" role="alert">{{ photosError }}</p>
          <p v-else-if="photos.length === 0" class="empty-message">Aucune photo pour ce colis.</p>
          <template v-else>
            <div class="main-photo">
              <ion-button
                fill="clear"
                :disabled="selectedPhotoIndex === 0"
                aria-label="Photo précédente"
                @click="selectedPhotoIndex -= 1"
              >
                <ion-icon :icon="chevronBackOutline" />
              </ion-button>
              <img
                :src="photos[selectedPhotoIndex].imageData"
                :alt="`Photo ${selectedPhotoIndex + 1} sur ${photos.length} du colis`"
              />
              <ion-button
                fill="clear"
                :disabled="selectedPhotoIndex === photos.length - 1"
                aria-label="Photo suivante"
                @click="selectedPhotoIndex += 1"
              >
                <ion-icon :icon="chevronForwardOutline" />
              </ion-button>
            </div>
            <p class="photo-counter">{{ selectedPhotoIndex + 1 }} / {{ photos.length }}</p>
            <div class="thumbnails" aria-label="Toutes les photos du colis">
              <button
                v-for="(photo, index) in photos"
                :key="photo.id"
                type="button"
                :aria-label="`Afficher la photo ${index + 1}`"
                :aria-current="selectedPhotoIndex === index"
                @click="selectedPhotoIndex = index"
              >
                <img :src="photo.imageData" :alt="`Miniature ${index + 1}`" />
              </button>
            </div>
          </template>
        </section>

        <section v-if="parcel.deliveryProofPath" class="delivery-proof">
          <h2>Preuve de livraison</h2>
          <ion-spinner v-if="proofLoading" name="crescent" />
          <p v-else-if="proofError" class="error-message" role="alert">{{ proofError }}</p>
          <img v-else-if="proofImage" :src="proofImage" alt="Preuve de livraison du colis" />
          <p v-else class="empty-message">La preuve de livraison n’est pas disponible.</p>
        </section>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { arrowBackOutline, chevronBackOutline, chevronForwardOutline, warningOutline } from 'ionicons/icons';
import { useRoute } from 'vue-router';
import type { Colis, ColisStatus } from '@/models/colis';
import { AuthService } from '@/services/auth';
import { listParcelPhotos, type ParcelPhoto } from '@/services/parcelPhotos';
import { getDeliveryProof } from '@/services/deliveryProof';
import { services } from '@/services/services';
import { userServices } from '@/services/userServices';
import { getOperationErrorMessage } from '@/utils/errors';
import Header from '@/components/Header.vue';

const route = useRoute();
const parcel = ref<Colis | null>(null);
const photos = ref<ParcelPhoto[]>([]);
const recipientName = ref('Destinataire');
const loading = ref(true);
const photosLoading = ref(false);
const proofLoading = ref(false);
const errorMessage = ref('');
const photosError = ref('');
const proofError = ref('');
const proofImage = ref('');
const selectedPhotoIndex = ref(0);

function statusLabel(status: ColisStatus): string {
  const labels: Record<ColisStatus, string> = {
    Enregistre: 'Enregistré',
    Depose: 'Déposé',
    Livre: 'Livré',
  };
  return labels[status];
}

function statusColor(status: ColisStatus): string {
  const colors: Record<ColisStatus, string> = {
    Enregistre: 'medium',
    Depose: 'primary',
    Livre: 'success',
  };
  return colors[status];
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

async function loadParcel() {
  loading.value = true;
  errorMessage.value = '';
  photosError.value = '';
  proofError.value = '';
  proofImage.value = '';
  photos.value = [];
  selectedPhotoIndex.value = 0;

  try {
    const user = await AuthService.getCurrentUser();
    const parcelId = route.params.id;
    if (!user || typeof parcelId !== 'string') {
      errorMessage.value = 'Votre session a expiré. Connectez-vous à nouveau.';
      return;
    }

    const loadedParcel = await services.getColisById(user.uid, parcelId);
    if (!loadedParcel) {
      errorMessage.value = 'Ce colis est introuvable.';
      return;
    }
    parcel.value = loadedParcel;

    try {
      const profile = await userServices.getUserProfile(loadedParcel.recipientId);
      recipientName.value = profile?.name || profile?.email || 'Destinataire';
    } catch (error) {
      console.error('Impossible de charger le profil du destinataire :', error);
    }

    const parcelPath = `users/${user.uid}/colis/${parcelId}`;
    photosLoading.value = true;
    try {
      photos.value = await listParcelPhotos(parcelPath);
    } catch (error) {
      photosError.value = getOperationErrorMessage(error, 'Impossible de charger les photos du colis.');
    } finally {
      photosLoading.value = false;
    }

    if (loadedParcel.deliveryProofPath) {
      proofLoading.value = true;
      try {
        proofImage.value = (await getDeliveryProof(loadedParcel.deliveryProofPath)) ?? '';
      } catch (error) {
        proofError.value = getOperationErrorMessage(error, 'Impossible de charger la preuve de livraison.');
      } finally {
        proofLoading.value = false;
      }
    }
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de charger la fiche du colis.');
  } finally {
    loading.value = false;
  }
}

onIonViewWillEnter(loadParcel);
</script>

<style scoped>
.state-box {
  display: flex;
  min-height: 24vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
}

.parcel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.parcel-heading h1 {
  margin: 8px 0;
  font-size: 1.35rem;
}

.parcel-heading p {
  color: var(--ion-color-medium);
}

.gallery,
.delivery-proof {
  margin: 24px 0;
}

.gallery h2,
.delivery-proof h2 {
  font-size: 1.1rem;
}

.main-photo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.main-photo img {
  width: min(100%, 520px);
  max-height: 55vh;
  border-radius: 12px;
  object-fit: contain;
}

.photo-counter,
.empty-message {
  color: var(--ion-color-medium);
  text-align: center;
}

.thumbnails {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 8px 0;
}

.thumbnails button {
  flex: 0 0 64px;
  height: 64px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 8px;
  background: transparent;
}

.thumbnails button[aria-current='true'] {
  border-color: var(--ion-color-primary);
}

.thumbnails img {
  width: 100%;
  height: 100%;
  border-radius: 6px;
  object-fit: cover;
}

.delivery-proof img {
  display: block;
  max-width: 100%;
  max-height: 55vh;
  margin: 0 auto;
  border-radius: 12px;
  object-fit: contain;
}

.error-message {
  color: var(--ion-color-danger);
}
</style>
