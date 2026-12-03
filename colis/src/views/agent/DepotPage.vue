<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="refresh($event)">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="checkingRole" class="state-box">
        <ion-spinner name="crescent" />
        <p>Vérification de l’accès…</p>
      </div>
      <div v-else-if="!isAgent" class="state-box" role="alert">
        <ion-icon :icon="lockClosedOutline" />
        <h2>Accès réservé aux agents</h2>
        <p>Ce compte n’a pas le rôle nécessaire pour gérer les dépôts.</p>
        <ion-button router-link="/tabs/colis">Retour à l’accueil</ion-button>
      </div>
      <template v-else>
        <section class="intro">
          <h1>Colis enregistrés</h1>
          <p>Voici tous les colis qui attendent leur dépôt.</p>
        </section>

        <ion-searchbar
          v-model="query"
          placeholder="Référence, identifiant, expéditeur, destinataire…"
          :debounce="150"
          aria-label="Rechercher parmi les colis enregistrés"
          @ionClear="query = ''"
        />

        <ion-text v-if="errorMessage" color="danger" class="feedback" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button fill="outline" size="small" @click="loadPending">Réessayer</ion-button>
        </ion-text>
        <ion-text v-if="successMessage" color="success" class="feedback" role="status">
          <p>{{ successMessage }}</p>
        </ion-text>

        <div v-if="loading" class="state-box">
          <ion-spinner name="crescent" />
          <p>Chargement des colis enregistrés…</p>
        </div>
        <div v-else-if="!errorMessage && pendingParcels.length === 0" class="state-box">
          <ion-icon :icon="cubeOutline" class="empty-icon" />
          <h2>Aucun colis en attente</h2>
          <p>Les nouveaux colis enregistrés apparaîtront ici.</p>
        </div>
        <div v-else-if="!errorMessage && filteredParcels.length === 0" class="state-box">
          <p>Aucun colis ne correspond à « {{ query }} ».</p>
          <ion-button fill="outline" @click="query = ''">Effacer la recherche</ion-button>
        </div>
        <template v-else-if="!errorMessage">
          <p class="results-count">
            {{ filteredParcels.length }} résultat{{ filteredParcels.length > 1 ? 's' : '' }}
            <span v-if="query"> sur {{ pendingParcels.length }} colis</span>
          </p>
          <ion-list>
            <ion-card v-for="parcel in visibleParcels" :key="parcel.path" class="parcel-card">
              <ion-card-header>
                <div class="parcel-heading">
                  <ion-card-title>{{ parcel.trackingNumber || 'Référence à venir' }}</ion-card-title>
                  <ion-badge color="medium">Enregistré</ion-badge>
                </div>
                <ion-card-subtitle>Identifiant : {{ parcel.id }}</ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <dl>
                  <div><dt>Expéditeur</dt><dd>{{ parcel.senderName }}</dd></div>
                  <div><dt>Destinataire</dt><dd>{{ parcel.recipientName }}</dd></div>
                  <div><dt>Description</dt><dd>{{ parcel.description }}</dd></div>
                  <div><dt>Poids</dt><dd>{{ parcel.weight }} kg</dd></div>
                </dl>
                <ion-button
                  expand="block"
                  :disabled="confirmingPath !== ''"
                  @click="confirmDeposit(parcel)"
                >
                  <ion-spinner v-if="confirmingPath === parcel.path" name="crescent" slot="start" />
                  {{ confirmingPath === parcel.path ? 'Confirmation…' : 'Confirmer le dépôt' }}
                </ion-button>
              </ion-card-content>
            </ion-card>
          </ion-list>
          <ion-button
            v-if="visibleParcels.length < filteredParcels.length"
            expand="block"
            fill="outline"
            @click="visibleCount += PAGE_SIZE"
          >
            Charger plus
          </ion-button>
        </template>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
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
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSpinner,
  IonText,
} from '@ionic/vue';
import { cubeOutline, lockClosedOutline } from 'ionicons/icons';
import type { UserProfile } from '@/models/user';
import { AuthService } from '@/services/auth';
import { agentColisService, type AgentParcel } from '@/services/agentColis';
import { userServices } from '@/services/userServices';
import { notificationsService } from '@/services/notifications';
import { usePushNotifications } from '@/composables/useNotifications';
import { notificationDeliveryMode } from '@/config/notifications';
import { getOperationErrorMessage } from '@/utils/errors';
import Header from '@/components/Header.vue';

const PAGE_SIZE = 20;
const { enqueueNotification } = usePushNotifications();
type DisplayParcel = AgentParcel & { senderName: string; recipientName: string };
const currentAgentId = ref('');
const checkingRole = ref(true);
const isAgent = ref(false);
const query = ref('');
const pendingParcels = ref<DisplayParcel[]>([]);
const loading = ref(false);
const confirmingPath = ref('');
const visibleCount = ref(PAGE_SIZE);
const errorMessage = ref('');
const successMessage = ref('');

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-FR')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const filteredParcels = computed(() => {
  const normalizedQuery = normalize(query.value);
  if (!normalizedQuery) return pendingParcels.value;

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  return pendingParcels.value
    .map((parcel) => {
      const reference = normalize(parcel.trackingNumber || '');
      const id = normalize(parcel.id);
      const searchable = normalize([
        parcel.trackingNumber,
        parcel.id,
        parcel.senderName,
        parcel.recipientName,
        parcel.description,
        String(parcel.weight),
      ].join(' '));
      const matches = terms.every((term) => searchable.includes(term));
      const rank = normalizedQuery === reference || normalizedQuery === id
        ? 0
        : reference.startsWith(normalizedQuery) || id.startsWith(normalizedQuery)
          ? 1
          : matches ? 2 : 3;
      return { parcel, matches, rank };
    })
    .filter((item) => item.matches)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.parcel);
});
const visibleParcels = computed(() => filteredParcels.value.slice(0, visibleCount.value));

function profileName(profile: UserProfile | undefined, fallback: string): string {
  return profile?.name || profile?.email || fallback;
}

async function checkAgentRole() {
  checkingRole.value = true;
  errorMessage.value = '';
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    currentAgentId.value = user.uid;
    const profile = await userServices.getUserProfile(user.uid);
    isAgent.value = profile?.role === 'Agent';
    if (isAgent.value) await loadPending();
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de vérifier le rôle agent.');
  } finally {
    checkingRole.value = false;
  }
}

async function loadPending() {
  if (!isAgent.value) return;
  loading.value = true;
  errorMessage.value = '';
  try {
    const [items, profiles] = await Promise.all([
      agentColisService.listPending(),
      userServices.getRecipients().catch(() => []),
    ]);
    const profilesById = new Map(profiles.map((profile) => [profile.id || '', profile]));
    pendingParcels.value = items.map((parcel) => ({
      ...parcel,
      senderName: profileName(profilesById.get(parcel.senderId), parcel.senderId),
      recipientName: profileName(profilesById.get(parcel.recipientId), parcel.recipientId),
    }));
    visibleCount.value = PAGE_SIZE;
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
    errorMessage.value = code.includes('permission-denied')
      ? 'Firestore refuse la lecture des colis. Vérifiez que les dernières règles sont publiées sur le projet colis-fa1f9.'
      : getOperationErrorMessage(error, 'Impossible de charger les colis enregistrés.');
  } finally {
    loading.value = false;
  }
}

async function confirmDeposit(parcel: DisplayParcel) {
  if (!currentAgentId.value || confirmingPath.value) return;
  confirmingPath.value = parcel.path;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    await agentColisService.confirmDeposit(parcel.path, currentAgentId.value);
    pendingParcels.value = pendingParcels.value.filter((item) => item.path !== parcel.path);
    const trackingNumber = parcel.trackingNumber || parcel.id;
    successMessage.value = `Dépôt confirmé pour ${trackingNumber}.`;

    const notification = {
      targetUserId: parcel.senderId,
      title: 'Votre colis a été déposé',
      body: `Votre colis ${trackingNumber} a bien été déposé.`,
      data: {
        parcelId: parcel.id,
        trackingNumber,
      },
    };
    const notificationOperations: Promise<unknown>[] = [
      notificationsService.create(notification, currentAgentId.value),
    ];
    if (notificationDeliveryMode === 'push') {
      notificationOperations.push(enqueueNotification(notification));
    }
    const notificationResults = await Promise.allSettled(notificationOperations);
    const failedOperations = notificationResults
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => getOperationErrorMessage(result.reason, 'Erreur inconnue.'));
    if (failedOperations.length) {
      errorMessage.value = `Dépôt confirmé, mais la notification n’a pas pu être entièrement traitée : ${failedOperations.join(' ')}`;
    }
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de confirmer ce dépôt.');
  } finally {
    confirmingPath.value = '';
  }
}

async function refresh(event: CustomEvent) {
  try {
    await loadPending();
  } finally {
    (event.target as HTMLIonRefresherElement | null)?.complete();
  }
}

onMounted(checkAgentRole);
watch(query, () => { visibleCount.value = PAGE_SIZE; });
</script>

<style scoped>
.intro h1 { margin-bottom: 4px; }
.intro p, .feedback p { color: var(--ion-color-medium); }
.feedback { display: block; margin: 12px 4px; }
.state-box { display: flex; min-height: 35vh; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
.empty-icon { color: var(--ion-color-medium); font-size: 48px; }
.results-count { color: var(--ion-color-medium); font-size: 0.9rem; }
.parcel-card { margin: 16px 0; }
.parcel-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
dl { display: grid; gap: 12px; margin: 0 0 18px; }
dl > div { display: grid; grid-template-columns: minmax(90px, 0.6fr) 1fr; gap: 8px; }
dt { color: var(--ion-color-medium); }
dd { margin: 0; overflow-wrap: anywhere; }
</style>
