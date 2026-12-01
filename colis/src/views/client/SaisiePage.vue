<template>
    <ion-page>
        <Header />
        <ion-content class="ion-padding">
            <div class="form-fields">
                <ion-input type="text" v-model="colis.description" label-placement="floating" fill="outline"
                    label="Description" :class="{ 'ion-invalid': errors.description }"
                    @ionInput="clearFieldError('description')"></ion-input>
                <ion-text v-if="errors.description" color="danger" class="field-error">
                    <p>{{ errors.description }}</p>
                </ion-text>
                <ion-input type="number" v-model="colis.weight" label-placement="floating" fill="outline"
                    label="Poids (kg)" :class="{ 'ion-invalid': errors.weight }"
                    @ionInput="clearFieldError('weight')"></ion-input>
                <ion-text v-if="errors.weight" color="danger" class="field-error">
                    <p>{{ errors.weight }}</p>
                </ion-text>
                <div class="recipient-field">
                    <ion-input v-model="recipientSearch" type="text" label="Destinataire" label-placement="floating"
                        fill="outline" autocomplete="off" :class="{ 'ion-invalid': errors.recipientId }"
                        @ionInput="clearRecipientSelection"></ion-input>
                    <ion-text v-if="errors.recipientId" color="danger" class="field-error">
                        <p>{{ errors.recipientId }}</p>
                    </ion-text>
                    <ion-list v-if="matchingRecipients.length" class="recipient-suggestions">
                        <ion-item v-for="recipient in matchingRecipients" :key="recipient.id" button
                            @click="selectRecipient(recipient)">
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
import { IonPage, IonContent, IonInput, IonItem, IonLabel, IonList, IonButton, IonSpinner, IonText } from '@ionic/vue';
import Header from '@/components/Header.vue';
import type { CreateColis } from '@/models/colis';
import type { UserProfile } from '@/models/user';
import { userServices } from '@/services/userServices';
import { computed, onMounted, ref } from 'vue';
import { OperationError, services } from '@/services/services';
import { AuthService } from '@/services/auth';
import { getOperationErrorMessage } from '@/utils/errors';

const colis = ref<CreateColis>({
    description: '',
    weight: 0,
    recipientId: ''
});
const recipientSearch = ref('');
const recipients = ref<UserProfile[]>([]);
const isLoadingRecipients = ref(true);
const recipientLoadError = ref('');
const envoi = ref(false);
const globalError = ref("");
const errors = ref<Record<string, string>>({});
const matchingRecipients = computed(() => {
    const query = recipientSearch.value.trim().toLocaleLowerCase('fr-FR');
    if (!query || colis.value.recipientId) return [];

    return recipients.value.filter((recipient) =>
        `${recipient.name ?? ''} ${recipient.email}`.toLocaleLowerCase('fr-FR').includes(query)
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
            'Impossible de charger les destinataires. Veuillez réessayer.'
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
        await services.createColis(user.uid, colis.value);
    } catch (error) {
        if (error instanceof OperationError) {
            globalError.value = error.message;
            errors.value = error.details;
        } else {
            globalError.value = getOperationErrorMessage(
                error,
                'Impossible d’envoyer la commande. Veuillez réessayer.'
            );
        }
    } finally {
        envoi.value = false;
    }
}

onMounted(loadRecipients);

</script>

<style scoped>
.form-fields {
    display: grid;
    gap: 16px;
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