<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <div v-if="checkingUser" class="state-box">
        <ion-spinner name="crescent" />
        <p>Chargement de vos réceptions…</p>
      </div>
      <div v-else-if="!recipientId" class="state-box" role="alert">
        <h2>Connectez-vous pour voir vos colis</h2>
        <ion-button router-link="/auth">Se connecter</ion-button>
      </div>
      <template v-else>
        <section class="intro">
          <h1>Mes réceptions</h1>
          <p>Confirmez un colis reçu et ajoutez une photo comme preuve.</p>
        </section>

        <ion-text v-if="errorMessage" color="danger" class="feedback" role="alert">
          <p>{{ errorMessage }}</p>
        </ion-text>
        <ion-text v-if="successMessage" color="success" class="feedback" role="status">
          <p>{{ successMessage }}</p>
        </ion-text>

        <div v-if="loading" class="state-box">
          <ion-spinner name="crescent" />
          <p>Recherche de vos colis…</p>
        </div>
        <div v-else-if="parcels.length === 0" class="state-box">
          <ion-icon :icon="checkmarkCircleOutline" class="empty-icon" />
          <h2>Aucun colis à réceptionner</h2>
          <p>Les colis adressés à votre compte apparaîtront ici.</p>
        </div>
        <ion-list v-else>
          <ion-card v-for="parcel in parcels" :key="parcel.path" class="parcel-card">
            <ion-card-header>
              <div class="parcel-heading">
                <ion-card-title>{{ parcel.trackingNumber || 'Référence à venir' }}</ion-card-title>
                <ion-badge :color="statusColor(parcel.status)">{{ statusLabel(parcel.status) }}</ion-badge>
              </div>
              <ion-card-subtitle>Expéditeur : {{ parcel.senderName }}</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <p>{{ parcel.description }} · {{ parcel.weight }} kg</p>

              <template v-if="parcel.status !== 'Livre'">
                <div class="photo-actions">
                  <input
                    :id="pickerId('camera', parcel)"
                    class="file-input"
                    type="file"
                    accept="image/jpeg,image/png"
                    capture="environment"
                    @change="selectPhoto($event, parcel)"
                  />
                  <input
                    :id="pickerId('gallery', parcel)"
                    class="file-input"
                    type="file"
                    accept="image/jpeg,image/png"
                    @change="selectPhoto($event, parcel)"
                  />
                  <ion-button fill="outline" @click="openPicker('camera', parcel)">
                    <ion-icon :icon="cameraOutline" slot="start" />
                    Prendre une photo
                  </ion-button>
                  <ion-button fill="outline" @click="openPicker('gallery', parcel)">
                    <ion-icon :icon="imagesOutline" slot="start" />
                    Galerie
                  </ion-button>
                </div>

                <div v-if="previewUrls[parcel.path]" class="proof-preview">
                  <img :src="previewUrls[parcel.path]" alt="Aperçu de la preuve de réception" />
                  <span>{{ selectedFiles[parcel.path]?.name }}</span>
                </div>
                <ion-button
                  expand="block"
                  :disabled="!selectedFiles[parcel.path] || confirmingPath !== ''"
                  @click="confirmReceipt(parcel)"
                >
                  <ion-spinner v-if="confirmingPath === parcel.path" name="crescent" slot="start" />
                  {{ confirmingPath === parcel.path ? 'Enregistrement…' : 'Confirmer la réception avec la photo' }}
                </ion-button>
              </template>

              <div v-else-if="parcel.deliveryProofPath" class="proof-viewer">
                <ion-button fill="clear" size="small" @click="toggleProof(parcel)">
                  {{ proofLoading[parcel.path] ? 'Chargement…' : proofImages[parcel.path] ? 'Masquer la preuve' : 'Voir la preuve photo' }}
                </ion-button>
                <img
                  v-if="proofImages[parcel.path]"
                  :src="proofImages[parcel.path]"
                  alt="Preuve photo de réception"
                />
              </div>
            </ion-card-content>
          </ion-card>
        </ion-list>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonIcon,
  IonList,
  IonPage,
  IonSpinner,
  IonText,
  onIonViewWillEnter,
} from '@ionic/vue';
import { cameraOutline, checkmarkCircleOutline, imagesOutline } from 'ionicons/icons';
import type { ColisStatus } from '@/models/colis';
import type { UserProfile } from '@/models/user';
import { AuthService } from '@/services/auth';
import { recipientColisService, type ReceivedParcel } from '@/services/recipientColis';
import { getDeliveryProof, prepareDeliveryProof, validateDeliveryProof } from '@/services/deliveryProof';
import { userServices } from '@/services/userServices';
import { getOperationErrorMessage } from '@/utils/errors';
import Header from '@/components/Header.vue';

type DisplayParcel = ReceivedParcel & { senderName: string };
const checkingUser = ref(true);
const recipientId = ref('');
const parcels = ref<DisplayParcel[]>([]);
const selectedFiles = ref<Record<string, File>>({});
const previewUrls = ref<Record<string, string>>({});
const proofImages = ref<Record<string, string>>({});
const proofLoading = ref<Record<string, boolean>>({});
const loading = ref(false);
const confirmingPath = ref('');
const errorMessage = ref('');
const successMessage = ref('');

const STATUS_LABEL: Record<ColisStatus, string> = {
  Enregistre: 'Enregistré',
  Depose: 'Déposé',
  Livre: 'Livré',
};
const STATUS_COLOR: Record<ColisStatus, string> = {
  Enregistre: 'medium',
  Depose: 'primary',
  Livre: 'success',
};
const statusLabel = (status: ColisStatus) => STATUS_LABEL[status];
const statusColor = (status: ColisStatus) => STATUS_COLOR[status];

function profileName(profile: UserProfile | undefined, fallback: string): string {
  return profile?.name || profile?.email || fallback;
}

async function loadParcels() {
  if (!recipientId.value) return;
  loading.value = true;
  errorMessage.value = '';
  try {
    const [items, profiles] = await Promise.all([
      recipientColisService.listForRecipient(recipientId.value),
      userServices.getRecipients().catch(() => []),
    ]);
    const profilesById = new Map(profiles.map((profile) => [profile.id || '', profile]));
    parcels.value = items.map((parcel) => ({
      ...parcel,
      senderName: profileName(profilesById.get(parcel.senderId), parcel.senderId),
    }));
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de charger les colis qui vous sont destinés.');
  } finally {
    loading.value = false;
  }
}

async function initialize() {
  checkingUser.value = true;
  try {
    const user = await AuthService.getCurrentUser();
    recipientId.value = user?.uid || '';
    if (recipientId.value) await loadParcels();
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de vérifier votre session.');
  } finally {
    checkingUser.value = false;
  }
}

function pickerId(kind: 'camera' | 'gallery', parcel: DisplayParcel): string {
  return `${kind}-${encodeURIComponent(parcel.id)}`;
}
function openPicker(kind: 'camera' | 'gallery', parcel: DisplayParcel) {
  document.getElementById(pickerId(kind, parcel))?.click();
}
function selectPhoto(event: Event, parcel: DisplayParcel) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const validationError = validateDeliveryProof(file);
  if (validationError) {
    errorMessage.value = validationError;
    return;
  }

  const oldPreview = previewUrls.value[parcel.path];
  if (oldPreview) URL.revokeObjectURL(oldPreview);
  selectedFiles.value[parcel.path] = file;
  previewUrls.value[parcel.path] = URL.createObjectURL(file);
  errorMessage.value = '';
  successMessage.value = '';
}

async function confirmReceipt(parcel: DisplayParcel) {
  const file = selectedFiles.value[parcel.path];
  if (!file || !recipientId.value || confirmingPath.value) return;
  confirmingPath.value = parcel.path;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const proof = await prepareDeliveryProof(file);
    await recipientColisService.confirmReceived(parcel.path, recipientId.value, proof);
    const now = new Date().toISOString();
    const proofPath = `${parcel.path}/deliveryProofs/current`;
    const index = parcels.value.findIndex((item) => item.path === parcel.path);
    if (index >= 0) {
      parcels.value[index] = {
        ...parcels.value[index],
        status: 'Livre',
        deliveryConfirmedAt: now,
        deliveryConfirmedBy: recipientId.value,
        deliveryProofPath: proofPath,
        deliveryProofContentType: proof.contentType,
        deliveryProofSize: proof.size,
      };
    }
    delete selectedFiles.value[parcel.path];
    const preview = previewUrls.value[parcel.path];
    if (preview) URL.revokeObjectURL(preview);
    delete previewUrls.value[parcel.path];
    successMessage.value = `Réception confirmée pour ${parcel.trackingNumber || parcel.id}.`;
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de confirmer la réception. Vérifiez les règles Firestore et la taille de la photo.');
  } finally {
    confirmingPath.value = '';
  }
}

async function toggleProof(parcel: DisplayParcel) {
  const proofPath = parcel.deliveryProofPath;
  if (!proofPath || proofLoading.value[parcel.path]) return;
  if (proofImages.value[parcel.path]) {
    delete proofImages.value[parcel.path];
    return;
  }

  proofLoading.value[parcel.path] = true;
  errorMessage.value = '';
  try {
    const image = await getDeliveryProof(proofPath);
    if (image) proofImages.value[parcel.path] = image;
    else errorMessage.value = 'La preuve photo n’est pas disponible.';
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de charger la preuve photo.');
  } finally {
    proofLoading.value[parcel.path] = false;
  }
}

onIonViewWillEnter(initialize);
onBeforeUnmount(() => {
  Object.values(previewUrls.value).forEach((url) => URL.revokeObjectURL(url));
});
</script>

<style scoped>
.intro h1 { margin-bottom: 4px; }
.intro p, .feedback p { color: var(--ion-color-medium); }
.feedback { display: block; margin: 12px 4px; }
.state-box { display: flex; min-height: 35vh; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
.empty-icon { color: var(--ion-color-success); font-size: 48px; }
.parcel-card { margin: 16px 0; }
.parcel-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.photo-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.file-input { display: none; }
.proof-preview { display: flex; align-items: center; gap: 12px; margin: 12px 0; }
.proof-preview img, .proof-viewer img { width: min(100%, 420px); max-height: 320px; object-fit: contain; border-radius: 8px; }
.proof-preview span { overflow-wrap: anywhere; color: var(--ion-color-medium); }
.proof-viewer { display: grid; justify-items: start; }
</style>
