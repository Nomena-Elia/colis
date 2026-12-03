<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <div class="form-fields">
        <ion-input
          type="text"
          v-model="colis.description"
          label-placement="floating"
          fill="outline"
          label="Description"
          :class="{ 'ion-invalid': errors.description }"
          @ionInput="clearFieldError('description')"
        ></ion-input>
        <ion-text v-if="errors.description" color="danger" class="field-error">
          <p>{{ errors.description }}</p>
        </ion-text>
        <ion-input
          type="number"
          v-model="colis.weight"
          label-placement="floating"
          fill="outline"
          label="Poids (kg)"
          :class="{ 'ion-invalid': errors.weight }"
          @ionInput="clearFieldError('weight')"
        ></ion-input>
        <ion-text v-if="errors.weight" color="danger" class="field-error">
          <p>{{ errors.weight }}</p>
        </ion-text>
        <ion-checkbox v-model="colis.fragile" label-placement="end"> Colis fragile </ion-checkbox>
        <section class="photo-field">
          <h2>Photos du colis (facultatif, jusqu’à 8)</h2>
          <div class="photo-actions">
            <ion-button fill="outline" :disabled="isPickingPhotos" @click="takeParcelPhoto">
              <ion-icon :icon="cameraOutline" slot="start" />
              {{ isPickingPhotos ? 'Ouverture…' : 'Prendre une photo' }}
            </ion-button>
            <ion-button fill="outline" :disabled="isPickingPhotos" @click="chooseParcelPhotos">
              <ion-icon :icon="imagesOutline" slot="start" />
              Choisir des photos
            </ion-button>
          </div>
          <div v-if="selectedPhotos.length" class="photo-previews">
            <div v-for="(photo, index) in selectedPhotos" :key="photo.previewUrl" class="photo-preview">
              <img :src="photo.previewUrl" :alt="`Photo ${index + 1} du colis`" />
              <ion-button
                fill="clear"
                color="danger"
                :aria-label="`Supprimer la photo ${index + 1}`"
                @click="removePhoto(index)"
              >
                <ion-icon :icon="trashOutline" />
              </ion-button>
            </div>
          </div>
          <ion-text v-if="photosError" color="danger" role="alert">
            <p>{{ photosError }}</p>
          </ion-text>
        </section>
        <div class="recipient-field">
          <ion-input
            v-model="recipientSearch"
            type="text"
            label="Destinataire"
            label-placement="floating"
            fill="outline"
            autocomplete="off"
            :class="{ 'ion-invalid': errors.recipientId }"
            @ionInput="clearRecipientSelection"
          ></ion-input>
          <ion-text v-if="errors.recipientId" color="danger" class="field-error">
            <p>{{ errors.recipientId }}</p>
          </ion-text>
          <ion-list v-if="matchingRecipients.length" class="recipient-suggestions">
            <ion-item
              v-for="recipient in matchingRecipients"
              :key="recipient.id"
              button
              @click="selectRecipient(recipient)"
            >
              <ion-label>
                <h2>{{ recipient.name || recipient.email }}</h2>
                <p v-if="recipient.name">{{ recipient.email }}</p>
              </ion-label>
            </ion-item>
          </ion-list>
          <p v-else-if="recipientSearch.trim() && !isLoadingRecipients" class="recipient-message">
            Aucun destinataire trouvé.
          </p>
          <p v-if="recipientLoadError" class="recipient-message" role="alert">
            {{ recipientLoadError }}
          </p>
          <ion-button v-if="recipientLoadError" fill="clear" size="small" @click="loadRecipients">
            Réessayer
          </ion-button>
        </div>
        <ion-text v-if="globalError" color="danger" role="alert" class="global-error">
          <p>{{ globalError }}</p>
        </ion-text>
        <ion-button expand="block" class="ion-margin-top" :disabled="envoi" @click="confirm">
          <ion-spinner v-if="envoi" name="crescent" />
          {{ envoi ? 'Envoi en cours…' : 'Envoyer la commande' }}
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonContent,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonButton,
  IonSpinner,
  IonText,
  IonCheckbox,
  IonIcon,
} from '@ionic/vue';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraDirection, EncodingType, MediaTypeSelection, type MediaResult } from '@capacitor/camera';
import { cameraOutline, imagesOutline, trashOutline } from 'ionicons/icons';
import Header from '@/components/Header.vue';
import type { CreateColis } from '@/models/colis';
import type { UserProfile } from '@/models/user';
import { userServices } from '@/services/userServices';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { MAX_COLIS_PHOTOS, OperationError, services } from '@/services/services';
import { AuthService } from '@/services/auth';
import { validateDeliveryProof } from '@/services/deliveryProof';
import { getOperationErrorMessage } from '@/utils/errors';

const colis = ref<CreateColis>({
  description: '',
  weight: 0,
  recipientId: '',
  fragile: false,
});
const selectedPhotos = ref<{ file: File; previewUrl: string }[]>([]);
const photosError = ref('');
const isPickingPhotos = ref(false);
const recipientSearch = ref('');
const recipients = ref<UserProfile[]>([]);
const isLoadingRecipients = ref(true);
const recipientLoadError = ref('');
const envoi = ref(false);
const globalError = ref('');
const errors = ref<Record<string, string>>({});
const matchingRecipients = computed(() => {
  const query = recipientSearch.value.trim().toLocaleLowerCase('fr-FR');
  if (!query || colis.value.recipientId) return [];

  return recipients.value.filter((recipient) =>
    `${recipient.name ?? ''} ${recipient.email}`.toLocaleLowerCase('fr-FR').includes(query),
  );
});

const clearFieldError = (field: string) => {
  delete errors.value[field];
  globalError.value = '';
};

const clearRecipientSelection = () => {
  colis.value.recipientId = '';
  clearFieldError('recipientId');
};

const loadRecipients = async () => {
  recipientLoadError.value = '';
  isLoadingRecipients.value = true;
  try {
    recipients.value = await userServices.getRecipients();
  } catch (error) {
    recipientLoadError.value = getOperationErrorMessage(
      error,
      'Impossible de charger les destinataires. Veuillez réessayer.',
    );
  } finally {
    isLoadingRecipients.value = false;
  }
};

const selectRecipient = (recipient: UserProfile) => {
  if (!recipient.id) return;
  recipientSearch.value = recipient.name || recipient.email;
  colis.value.recipientId = recipient.id;
};

async function mediaToFile(media: MediaResult): Promise<File> {
  const source = media.webPath || (media.uri ? Capacitor.convertFileSrc(media.uri) : '');
  if (!source) throw new Error('La photo prise ou sélectionnée est inaccessible.');

  const response = await fetch(source);
  if (!response.ok) throw new Error('Impossible de lire la photo depuis cet appareil.');
  const blob = await response.blob();
  return new File([blob], `colis-${Date.now()}.jpg`, {
    type: blob.type || 'image/jpeg',
    lastModified: Date.now(),
  });
}

function appendPhotos(files: File[]) {
  photosError.value = '';
  for (const file of files) {
    if (selectedPhotos.value.length >= MAX_COLIS_PHOTOS) {
      photosError.value = `Vous pouvez joindre au maximum ${MAX_COLIS_PHOTOS} photos.`;
      break;
    }
    const validationError = validateDeliveryProof(file);
    if (validationError) {
      photosError.value = validationError;
      continue;
    }
    selectedPhotos.value.push({ file, previewUrl: URL.createObjectURL(file) });
  }
}

function isPickerCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error.code === 'OS-PLUG-CAMR-0006' || error.code === 'OS-PLUG-CAMR-0020')
  );
}

async function takeParcelPhoto() {
  if (isPickingPhotos.value) return;
  if (selectedPhotos.value.length >= MAX_COLIS_PHOTOS) {
    photosError.value = `Vous pouvez joindre au maximum ${MAX_COLIS_PHOTOS} photos.`;
    return;
  }

  photosError.value = '';
  isPickingPhotos.value = true;
  try {
    const photo = await Camera.takePhoto({
      quality: 90,
      targetWidth: 1600,
      targetHeight: 1600,
      correctOrientation: true,
      encodingType: EncodingType.JPEG,
      cameraDirection: CameraDirection.Rear,
    });
    appendPhotos([await mediaToFile(photo)]);
  } catch (error) {
    if (!isPickerCancelled(error)) {
      photosError.value = getOperationErrorMessage(error, 'Impossible de prendre une photo.');
    }
  } finally {
    isPickingPhotos.value = false;
  }
}

async function chooseParcelPhotos() {
  if (isPickingPhotos.value) return;
  const remainingSlots = MAX_COLIS_PHOTOS - selectedPhotos.value.length;
  if (remainingSlots <= 0) {
    photosError.value = `Vous pouvez joindre au maximum ${MAX_COLIS_PHOTOS} photos.`;
    return;
  }

  photosError.value = '';
  isPickingPhotos.value = true;
  try {
    const { results } = await Camera.chooseFromGallery({
      mediaType: MediaTypeSelection.Photo,
      allowMultipleSelection: true,
      limit: remainingSlots,
      quality: 90,
      correctOrientation: true,
    });
    const files = await Promise.all(results.map(mediaToFile));
    appendPhotos(files);
  } catch (error) {
    if (!isPickerCancelled(error)) {
      photosError.value = getOperationErrorMessage(error, 'Impossible de choisir les photos.');
    }
  } finally {
    isPickingPhotos.value = false;
  }
}

function removePhoto(index: number) {
  const [removed] = selectedPhotos.value.splice(index, 1);
  if (removed) URL.revokeObjectURL(removed.previewUrl);
  photosError.value = '';
}

async function confirm() {
  if (envoi.value) return;
  envoi.value = true;
  globalError.value = '';
  errors.value = {};

  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      globalError.value = 'Votre session a expiré. Connectez-vous à nouveau.';
      return;
    }
    await services.createColis(
      user.uid,
      colis.value,
      selectedPhotos.value.map(({ file }) => file),
    );
  } catch (error) {
    if (error instanceof OperationError) {
      globalError.value = error.message;
      errors.value = error.details;
    } else {
      globalError.value = getOperationErrorMessage(error, 'Impossible d’envoyer la commande. Veuillez réessayer.');
    }
  } finally {
    envoi.value = false;
  }
}

onMounted(loadRecipients);
onBeforeUnmount(() => {
  for (const photo of selectedPhotos.value) URL.revokeObjectURL(photo.previewUrl);
});
</script>

<style scoped>
.form-fields {
  display: grid;
  gap: 16px;
}

.photo-field {
  display: grid;
  gap: 12px;
}

.photo-field h2 {
  margin: 0;
  font-size: 1rem;
}

.photo-actions,
.photo-previews {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.photo-preview {
  position: relative;
}

.photo-preview img {
  width: 88px;
  height: 88px;
  border-radius: 8px;
  object-fit: cover;
}

.photo-preview ion-button {
  position: absolute;
  top: -8px;
  right: -8px;
  --background: var(--ion-background-color);
  --border-radius: 50%;
}

.recipient-field {
  position: relative;
}

.recipient-suggestions {
  position: absolute;
  z-index: 10;
  width: 100%;
  margin: 4px 0 0;
  border: 1px solid var(--ion-color-step-200);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 16%);
}

.recipient-message {
  margin: 8px 4px;
  color: var(--ion-color-medium);
}

.field-error,
.global-error {
  display: block;
}

.field-error p,
.global-error p {
  margin: 4px 0 0;
}
</style>
