<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonSpinner,
} from '@ionic/vue';
import {
  cubeOutline,
  personOutline,
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  logoGoogle,
  logoFacebook,
} from 'ionicons/icons';

const props = withDefaults(
  defineProps<{
    isLogin?: boolean;
    erreur?: string;
    isSubmitting?: boolean;
    isGoogleLoading?: boolean;
    isFacebookLoading?: boolean
  }>(),
  {
    isLogin: true,
    erreur: '',
    isSubmitting: false,
    isGoogleLoading: false,
    isFacebookLoading: false,
  }
);

const emit = defineEmits<{
  (e: 'submit-email', payload: { email: string; password: string }): void;
  (e: 'submit-google'): void;
  (e: 'clear-error'): void;
  (e: 'submit-facebook'): void;
}>();

const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const emailError = ref('');
const passwordError = ref('');
const confirmPasswordError = ref('');
const showPassword = ref(false);

const isBusy = computed(() => props.isSubmitting || props.isGoogleLoading);

const resetErrors = () => {
  emailError.value = '';
  passwordError.value = '';
  confirmPasswordError.value = '';
};

watch(
  () => props.isLogin,
  () => {
    resetErrors();
    confirmPassword.value = '';
    emit('clear-error');
  }
);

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

const validateConfirmPassword = (): boolean => {
  if (props.isLogin) {
    confirmPasswordError.value = '';
    return true;
  }
  if (!confirmPassword.value) {
    confirmPasswordError.value = 'La confirmation du mot de passe est requise.';
    return false;
  }
  if (confirmPassword.value !== password.value) {
    confirmPasswordError.value = 'Les mots de passe ne correspondent pas.';
    return false;
  }
  confirmPasswordError.value = '';
  return true;
};

const validateForm = (): boolean => {
  const validEmail = validateEmail();
  const validPassword = validatePassword();
  const validConfirm = validateConfirmPassword();
  return validEmail && validPassword && validConfirm;
};

const onEmailInput = () => {
  if (emailError.value) validateEmail();
  if (props.erreur) emit('clear-error');
};

const onPasswordInput = () => {
  if (passwordError.value) validatePassword();
  if (!props.isLogin && confirmPassword.value) validateConfirmPassword();
  if (props.erreur) emit('clear-error');
};

const onConfirmPasswordInput = () => {
  if (confirmPasswordError.value) validateConfirmPassword();
  if (props.erreur) emit('clear-error');
};

const handleSubmit = () => {
  if (props.erreur) emit('clear-error');
  if (!validateForm()) return;

  emit('submit-email', {
    email: email.value.trim(),
    password: password.value,
  });
};

const handleGoogle = () => {
  resetErrors();
  if (props.erreur) emit('clear-error');
  emit('submit-google');
};

const handleFacebook = () => {
    resetErrors();
    if(props.erreur) emit('clear-error');
    emit('submit-facebook');
}
</script>

<template>
  <div class="auth-card">
    <div class="auth-header">
      <div class="context-tag">SUIVI LOGISTIQUE</div>
      <div class="brand-badge">
        <ion-icon :icon="cubeOutline" />
      </div>
      <h1>{{ isLogin ? 'Connexion' : 'Créer un compte' }}</h1>
      <p>
        {{
          isLogin
            ? 'Connecte-toi pour suivre tes expéditions et livraisons'
            : 'Inscris-toi pour gérer et suivre tes colis en temps réel'
        }}
      </p>
    </div>

    <form @submit.prevent="handleSubmit" novalidate class="auth-form">

      <div class="field-group">
        <ion-input
          v-model="email"
          type="email"
          label="Adresse e-mail"
          label-placement="floating"
          fill="outline"
          autocomplete="email"
          inputmode="email"
          :disabled="isBusy"
          :class="{ 'ion-invalid': !!emailError }"
          @ionInput="onEmailInput"
          @ionBlur="validateEmail"
        >
          <ion-icon slot="start" :icon="mailOutline" class="input-icon" />
        </ion-input>
        <ion-text color="danger" v-if="emailError" class="field-error">
          <p>{{ emailError }}</p>
        </ion-text>
      </div>

      <div class="field-group">
        <ion-input
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          label="Mot de passe"
          label-placement="floating"
          fill="outline"
          :autocomplete="isLogin ? 'current-password' : 'new-password'"
          :disabled="isBusy"
          :class="{ 'ion-invalid': !!passwordError }"
          @ionInput="onPasswordInput"
          @ionBlur="validatePassword"
        >
          <ion-icon slot="start" :icon="lockClosedOutline" class="input-icon" />
          <button
            slot="end"
            type="button"
            class="toggle-password-btn"
            :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            :disabled="isBusy"
            @click="showPassword = !showPassword"
          >
            <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
          </button>
        </ion-input>
        <ion-text color="danger" v-if="passwordError" class="field-error">
          <p>{{ passwordError }}</p>
        </ion-text>
      </div>

      <div v-if="!isLogin" class="field-group">
        <ion-input
          v-model="confirmPassword"
          :type="showPassword ? 'text' : 'password'"
          label="Confirmer le mot de passe"
          label-placement="floating"
          fill="outline"
          autocomplete="new-password"
          :disabled="isBusy"
          :class="{ 'ion-invalid': !!confirmPasswordError }"
          @ionInput="onConfirmPasswordInput"
          @ionBlur="validateConfirmPassword"
        >
          <ion-icon slot="start" :icon="lockClosedOutline" class="input-icon" />
        </ion-input>
        <ion-text color="danger" v-if="confirmPasswordError" class="field-error">
          <p>{{ confirmPasswordError }}</p>
        </ion-text>
      </div>

      <div v-if="erreur" class="global-error" role="alert">
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
      </div>

      <ion-button
        expand="block"
        type="submit"
        class="primary-btn"
        :disabled="isBusy"
      >
        <ion-spinner v-if="isSubmitting" name="crescent" class="btn-spinner" />
        <span>
          {{
            isSubmitting
              ? isLogin
                ? 'Vérification...'
                : 'Création du compte...'
              : isLogin
                ? 'Accéder au suivi'
                : 'Créer mon compte'
          }}
        </span>
      </ion-button>

      <div class="divider">
        <span>ou</span>
      </div>

      <ion-button
        expand="block"
        type="button"
        fill="outline"
        class="google-btn"
        :disabled="isBusy"
        @click="handleGoogle"
      >
        <ion-spinner v-if="isGoogleLoading" name="crescent" class="btn-spinner" />
        <ion-icon v-else slot="start" :icon="logoGoogle" />
        <span>{{ isGoogleLoading ? 'Redirection...' : 'Continuer avec Google' }}</span>
      </ion-button>
      <ion-button
        expand="block"
        type="button"
        fill="outline"
        class="google-btn"
        :disabled="isBusy"
        @click="handleFacebook"
      >
        <ion-spinner v-if="isFacebookLoading" name="crescent" class="btn-spinner" />
        <ion-icon v-else slot="start" :icon="logoFacebook" />
        <span>{{ isFacebookLoading ? 'Redirection...' : 'Continuer avec Facebook' }}</span>
      </ion-button>
    </form>

    <div class="auth-footer">
      <span>Statuts temps réel · Bordereaux · Historique</span>
    </div>
  </div>
</template>

<style scoped>

</style>