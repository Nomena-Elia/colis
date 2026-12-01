<template>
    <ion-page>
        <Header />
        <ion-content>
            <div>
                <ion-input type="text" v-model="colis.description" label-placement="floating" fill="outline" label="Description"></ion-input>
                <ion-input type="number" v-model="colis.weight" label-placement="floating" fill="outline" label="Poids (kg)"></ion-input>
                <!-- {{ colis.description }} -->
            </div>
        </ion-content>
    </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonToolbar, IonTitle, IonButton, IonInput } from '@ionic/vue';
import Header from '@/components/Header.vue';
import { CreateColis } from '@/models/colis';
import { ref } from 'vue';
// import Header from '@/components/Header.vue';
const colis = ref<CreateColis>({
    description: '',
    weight: 0,
    recipientId: ''
});

</script>