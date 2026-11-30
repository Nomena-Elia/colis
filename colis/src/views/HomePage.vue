<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonContent,
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonSpinner,
} from '@ionic/vue';
import {
  cubeOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  logoGoogle,
} from 'ionicons/icons';
import { AuthService } from '@/services/auth';
import { getFirebaseAuthErrorMessage } from '@/utils/authErrors';

const router = useRouter();

const email = ref('');
const password = ref('');
const erreur = ref('');

const emailError = ref('');
const passwordError = ref('');
const showPassword = ref(false);
const isSubmitting = ref(false);
const isGoogleLoading = ref(false);

const isBusy = computed(() => isSubmitting.value || isGoogleLoading.value);

const validateEmail = (): boolean => {
  const trimmed = email.value.trim();
  if (!trimmed) {
    emailError.value = 'L’adresse e-mail est requise.';
    return false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    emailError.value = 'Format d’e-mail invalide.';
    return false;
  }
  emailError.value = '';
  return true;
};

const validatePassword = (): boolean => {
  if (!password.value) {
    passwordError.value = 'Le mot de passe est requis.';
    return false;
  }
  if (password.value.length < 6) {
    passwordError.value = 'Minimum 6 caractères requis.';
    return false;
  }
  passwordError.value = '';
  return true;
};

const validateForm = (): boolean => {
  const validEmail = validateEmail();
  const validPassword = validatePassword();
  return validEmail && validPassword;
};

const onEmailInput = () => {
  if (emailError.value) validateEmail();
  if (erreur.value) erreur.value = '';
};

const onPasswordInput = () => {
  if (passwordError.value) validatePassword();
  if (erreur.value) erreur.value = '';
};

const loginEmail = async () => {
  erreur.value = '';
  if (!validateForm()) return;

  isSubmitting.value = true;
  try {
    await AuthService.loginEmail({
      email: email.value.trim(),
      password: password.value,
    });
    router.replace('/home');
  } catch (e: any) {
    erreur.value = getFirebaseAuthErrorMessage(e, 'Erreur de connexion');
  } finally {
    isSubmitting.value = false;
  }
};

const loginGoogle = async () => {
  erreur.value = '';
  emailError.value = '';
  passwordError.value = '';
  isGoogleLoading.value = true;
  try {
    await AuthService.loginGoogle();
    router.replace('/home');
  } catch (e: any) {
    erreur.value = getFirebaseAuthErrorMessage(e, 'Erreur de connexion');
  } finally {
    isGoogleLoading.value = false;
  }
};
</script>

<template>
  <ion-page class="login-page">
    <ion-content class="login-content ion-padding">
      <div class="login-wrapper">
        <div class="login-card">
          <div class="login-header">
            <div class="context-tag">SUIVI LOGISTIQUE</div>
            <div class="brand-badge">
              <ion-icon :icon="cubeOutline" />
            </div>
            <h1>Suivi de colis</h1>
            <p>Connecte-toi pour suivre tes expéditions et livraisons</p>
          </div>

          <form @submit.prevent="loginEmail" novalidate class="login-form">
            <div class="field-group">
              <ion-input v-model="email" type="email" label="Adresse e-mail" label-placement="floating" fill="outline"
                autocomplete="email" inputmode="email" :disabled="isBusy" :class="{ 'ion-invalid': !!emailError }"
                @ionInput="onEmailInput" @ionBlur="validateEmail">
                <ion-icon slot="start" :icon="mailOutline" class="input-icon" />
              </ion-input>
              <ion-text color="danger" v-if="emailError" class="field-error">
                <p>{{ emailError }}</p>
              </ion-text>
            </div>

            <div class="field-group">
              <ion-input v-model="password" :type="showPassword ? 'text' : 'password'" label="Mot de passe"
                label-placement="floating" fill="outline" autocomplete="current-password" :disabled="isBusy"
                :class="{ 'ion-invalid': !!passwordError }" @ionInput="onPasswordInput" @ionBlur="validatePassword">
                <ion-icon slot="start" :icon="lockClosedOutline" class="input-icon" />
                <button slot="end" type="button" class="toggle-password-btn"
                  :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" :disabled="isBusy"
                  @click="showPassword = !showPassword">
                  <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
                </button>
              </ion-input>
              <ion-text color="danger" v-if="passwordError" class="field-error">
                <p>{{ passwordError }}</p>
              </ion-text>
            </div>

            <div v-if="erreur" class="global-error" role="alert">
              <ion-text color="danger">
                <p>{{ erreur }}</p>
              </ion-text>
            </div>

            <ion-button expand="block" type="submit" class="primary-btn" :disabled="isBusy">
              <ion-spinner v-if="isSubmitting" name="crescent" class="btn-spinner" />
              <span>{{ isSubmitting ? 'Vérification...' : 'Accéder au suivi' }}</span>
            </ion-button>

            <div class="divider">
              <span>ou</span>
            </div>

            <ion-button expand="block" type="button" fill="outline" class="google-btn" :disabled="isBusy"
              @click="loginGoogle">
              <ion-spinner v-if="isGoogleLoading" name="crescent" class="btn-spinner" />
              <ion-icon v-else slot="start" :icon="logoGoogle" />
              <span>{{ isGoogleLoading ? 'Redirection...' : 'Continuer avec Google' }}</span>
            </ion-button>
          </form>

          <div class="login-footer">
            <span>Statuts temps réel · Bordereaux · Historique</span>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<style scoped></style>