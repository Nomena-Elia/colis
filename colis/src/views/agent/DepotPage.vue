<template>
  <ion-page>
    <Header />
    <ion-content class="ion-padding">
      <div v-if="checkingRole" class="state-box">
        <ion-spinner name="crescent" />
        <p>Vérification de l’accès…</p>
      </div>
      <div v-else-if="!isAgent" class="state-box" role="alert">
        <ion-icon :icon="lockClosedOutline" />
        <h2>Accès réservé aux agents</h2>
        <p>Ce compte n’a pas le rôle nécessaire pour confirmer un dépôt.</p>
        <ion-button router-link="/tabs/colis">Retour à l’accueil</ion-button>
      </div>
      <template v-else>
        <section class="intro">
          <h1>Confirmer un dépôt</h1>
          <p>Recherchez un colis avec sa référence ou son identifiant.</p>
        </section>

        <ion-searchbar
          v-model="query"
          placeholder="Référence ou identifiant du colis"
          :debounce="250"
          @ionClear="clearResults"
        />
        <ion-button expand="block" :disabled="searching || !query.trim()" @click="search">
          <ion-spinner v-if="searching" name="crescent" slot="start" />
          {{ searching ? 'Recherche…' : 'Rechercher' }}
        </ion-button>

        <ion-text v-if="successMessage" color="success" class="feedback" role="status">
          <p>{{ successMessage }}</p>
        </ion-text>
        <ion-text v-if="errorMessage" color="danger" class="feedback" role="alert">
          <p>{{ errorMessage }}</p>
        </ion-text>

        <div v-if="searched && !searching && results.length === 0" class="state-box">
          <p>Aucun colis en attente ne correspond à cette référence ou à cet identifiant.</p>
        </div>
        <ion-list v-if="results.length">
          <ion-card v-for="parcel in results" :key="parcel.path" class="parcel-card">
            <ion-card-header>
              <div class="parcel-heading">
                <ion-card-title>{{ parcel.trackingNumber || parcel.id }}</ion-card-title>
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
                :disabled="confirmingPath === parcel.path"
                @click="confirmDeposit(parcel)"
              >
                <ion-spinner v-if="confirmingPath === parcel.path" name="crescent" slot="start" />
                {{ confirmingPath === parcel.path ? 'Confirmation…' : 'Confirmer le dépôt' }}
              </ion-button>
            </ion-card-content>
          </ion-card>
        </ion-list>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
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
  IonSearchbar,
  IonSpinner,
  IonText,
} from '@ionic/vue';
import { lockClosedOutline } from 'ionicons/icons';
import type { UserProfile } from '@/models/user';
import { AuthService } from '@/services/auth';
import { agentColisService, type AgentParcel } from '@/services/agentColis';
import { userServices } from '@/services/userServices';
import { getOperationErrorMessage } from '@/utils/errors';
import Header from '@/components/Header.vue';

type DisplayParcel = AgentParcel & { senderName: string; recipientName: string };
const currentAgentId = ref('');
const checkingRole = ref(true);
const isAgent = ref(false);
const query = ref('');
const results = ref<DisplayParcel[]>([]);
const searching = ref(false);
const searched = ref(false);
const confirmingPath = ref('');
const errorMessage = ref('');
const successMessage = ref('');

function profileName(profile: UserProfile | null, fallback: string): string {
  return profile?.name || profile?.email || fallback;
}

async function checkAgentRole() {
  checkingRole.value = true;
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    currentAgentId.value = user.uid;
    const profile = await userServices.getUserProfile(user.uid);
    isAgent.value = profile?.role === 'Agent';
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de vérifier votre rôle.');
  } finally {
    checkingRole.value = false;
  }
}

async function search() {
  if (!isAgent.value || !query.value.trim()) return;
  searching.value = true;
  searched.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const matches = await agentColisService.findPending(query.value);
    results.value = await Promise.all(matches.map(async (parcel) => {
      const [sender, recipient] = await Promise.all([
        userServices.getUserProfile(parcel.senderId).catch(() => null),
        userServices.getUserProfile(parcel.recipientId).catch(() => null),
      ]);
      return {
        ...parcel,
        senderName: profileName(sender, parcel.senderId),
        recipientName: profileName(recipient, parcel.recipientId),
      };
    }));
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de rechercher les colis.');
  } finally {
    searching.value = false;
  }
}

async function confirmDeposit(parcel: DisplayParcel) {
  if (!currentAgentId.value || confirmingPath.value) return;
  confirmingPath.value = parcel.path;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    await agentColisService.confirmDeposit(parcel.path, currentAgentId.value);
    results.value = results.value.filter((item) => item.path !== parcel.path);
    successMessage.value = `Dépôt confirmé pour ${parcel.trackingNumber || parcel.id}.`;
  } catch (error) {
    errorMessage.value = getOperationErrorMessage(error, 'Impossible de confirmer ce dépôt.');
  } finally {
    confirmingPath.value = '';
  }
}

function clearResults() {
  results.value = [];
  searched.value = false;
  errorMessage.value = '';
  successMessage.value = '';
}

onMounted(checkAgentRole);
</script>

<style scoped>
.intro h1 { margin-bottom: 4px; }
.intro p, .feedback p { color: var(--ion-color-medium); }
.feedback { display: block; margin: 12px 4px; }
.state-box { display: flex; min-height: 35vh; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
.parcel-card { margin: 16px 0; }
.parcel-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
dl { display: grid; gap: 12px; margin: 0 0 18px; }
dl > div { display: grid; grid-template-columns: minmax(90px, 0.6fr) 1fr; gap: 8px; }
dt { color: var(--ion-color-medium); }
dd { margin: 0; overflow-wrap: anywhere; }
</style>
