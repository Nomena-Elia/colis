<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="refresh($event)">
        <ion-refresher-content />
      </ion-refresher>

      <ion-searchbar
        v-model="searchQuery"
        placeholder="Rechercher un destinataire ou une référence"
        :debounce="150"
        aria-label="Rechercher un destinataire ou une référence"
      />
      <ion-segment v-model="selectedStatus" scrollable aria-label="Filtrer les colis par statut">
        <ion-segment-button value="all"><ion-label>Tous</ion-label></ion-segment-button>
        <ion-segment-button value="Enregistre"><ion-label>Enregistré</ion-label></ion-segment-button>
        <ion-segment-button value="Depose"><ion-label>Déposé</ion-label></ion-segment-button>
        <ion-segment-button value="Livre"><ion-label>Livré</ion-label></ion-segment-button>
      </ion-segment>

      <div v-if="loading" class="state-box">
        <ion-spinner name="crescent" />
        <p>Chargement de vos colis…</p>
      </div>
      <div v-else-if="errorMessage" class="state-box" role="alert">
        <p>{{ errorMessage }}</p>
        <ion-button @click="loadParcels">Réessayer</ion-button>
      </div>
      <div v-else-if="parcels.length === 0" class="state-box">
        <ion-icon :icon="cubeOutline" class="empty-icon" />
        <h2>Aucun colis pour le moment</h2>
        <p>Les colis que vous envoyez apparaîtront ici.</p>
        <ion-button router-link="/tabs/saisie">Créer un colis</ion-button>
      </div>
      <div v-else-if="filteredParcels.length === 0" class="state-box">
        <p>Aucun colis ne correspond à votre recherche ou à ce statut.</p>
        <ion-button fill="outline" @click="clearFilters">Effacer les filtres</ion-button>
      </div>
      <template v-else>
        <p class="results-count">{{ filteredParcels.length }} colis</p>
        <ion-list>
          <ion-item v-for="parcel in visibleParcels" :key="parcel.id || parcel.trackingNumber">
            <ion-label>
              <div class="parcel-heading">
                <strong>{{ parcel.recipientName }}</strong>
                <ion-badge :color="statusColor(parcel.status)">{{ statusLabel(parcel.status) }}</ion-badge>
              </div>
              <p>{{ parcel.description }}</p>
              <small>Référence : {{ parcel.trackingNumber || 'En attente' }}</small>
              <small v-if="parcel.weight"> · {{ parcel.weight }} kg</small>
              <div v-if="parcel.deliveryProofPath" class="delivery-proof">
                <ion-button fill="clear" size="small" @click="toggleProof(parcel)">
                  {{ proofLoading[parcel.deliveryProofPath] ? 'Chargement…' : proofImages[parcel.deliveryProofPath] ? 'Masquer la preuve' : 'Voir la preuve de livraison' }}
                </ion-button>
                <img
                  v-if="proofImages[parcel.deliveryProofPath]"
                  :src="proofImages[parcel.deliveryProofPath]"
                  alt="Preuve de livraison du colis"
                />
                <small v-if="proofError" class="proof-error">{{ proofError }}</small>
              </div>
            </ion-label>
          </ion-item>
        </ion-list>
        <ion-button
          v-if="visibleParcels.length < filteredParcels.length"
          expand="block"
          fill="outline"
          class="load-more"
          @click="visibleCount += PAGE_SIZE"
        >
          Charger plus
        </ion-button>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { cubeOutline } from 'ionicons/icons';
import Header from '@/components/Header.vue';
import type { Colis, ColisStatus } from '@/models/colis';
import { AuthService } from '@/services/auth';
import { services } from '@/services/services';
import { userServices } from '@/services/userServices';
import { getOperationErrorMessage } from '@/utils/errors';
import { getDeliveryProof } from '@/services/deliveryProof';

const PAGE_SIZE = 20;
type ListParcel = Colis & { recipientName: string };
const parcels = ref<ListParcel[]>([]);
const loading = ref(true);
const errorMessage = ref('');
const searchQuery = ref('');
const selectedStatus = ref<'all' | ColisStatus>('all');
const visibleCount = ref(PAGE_SIZE);
const proofImages = ref<Record<string, string>>({});
const proofLoading = ref<Record<string, boolean>>({});
const proofError = ref('');

const filteredParcels = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('fr-FR');
  return parcels.value.filter((parcel) => {
    if (selectedStatus.value !== 'all' && parcel.status !== selectedStatus.value) return false;
    return !query
      || parcel.recipientName.toLocaleLowerCase('fr-FR').includes(query)
      || parcel.trackingNumber.toLocaleLowerCase('fr-FR').includes(query);
  });
});
const visibleParcels = computed(() => filteredParcels.value.slice(0, visibleCount.value));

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

async function loadParcels() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      errorMessage.value = 'Votre session a expiré. Connectez-vous à nouveau.';
      parcels.value = [];
      return;
    }

    // La sous-collection est déterminée par l’identifiant du compte connecté.
    const result = await services.getColis(user.uid);
    const items = result ?? [];
    let recipientNames = new Map<string, string>();
    try {
      const recipients = await userServices.getRecipients();
      recipientNames = new Map(recipients.map((recipient) => [recipient.id ?? '', recipient.name || recipient.email]));
    } catch {
      // Les colis restent consultables même si les profils des destinataires ne chargent pas.
    }
    parcels.value = items.map((parcel) => ({
      ...parcel,
      recipientName: recipientNames.get(parcel.recipientId) || 'Destinataire',
    }));
    visibleCount.value = PAGE_SIZE;
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de charger vos colis pour le moment.');
  } finally {
    loading.value = false;
  }
}

function clearFilters() {
  searchQuery.value = '';
  selectedStatus.value = 'all';
}
async function toggleProof(parcel: ListParcel) {
  const path = parcel.deliveryProofPath;
  if (!path || proofLoading.value[path]) return;
  proofError.value = '';
  if (proofImages.value[path]) {
    delete proofImages.value[path];
    return;
  }

  proofLoading.value[path] = true;
  try {
    const image = await getDeliveryProof(path);
    if (image) proofImages.value[path] = image;
    else proofError.value = 'La preuve de livraison n’est pas disponible.';
  } catch (error) {
    proofError.value = getOperationErrorMessage(error, 'Impossible de charger la preuve de livraison.');
  } finally {
    proofLoading.value[path] = false;
  }
}
async function refresh(event: CustomEvent) {
  try {
    await loadParcels();
  } finally {
    (event.target as HTMLIonRefresherElement | null)?.complete();
  }
}
watch([searchQuery, selectedStatus], () => { visibleCount.value = PAGE_SIZE; });
onIonViewWillEnter(loadParcels);
</script>

<style scoped>
.state-box {
  display: flex;
  min-height: 45vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
}
.state-box h2,
.state-box p { margin: 0; }
.empty-icon { color: var(--ion-color-medium); font-size: 48px; }
.results-count { color: var(--ion-color-medium); font-size: 0.9rem; }
.parcel-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.load-more { margin-top: 16px; }
.delivery-proof { display: flex; align-items: center; gap: 8px; margin-top: 10px; color: var(--ion-color-primary); }
.delivery-proof img { width: 56px; height: 56px; object-fit: cover; border-radius: 6px; }
.proof-error { color: var(--ion-color-danger); }
</style>
