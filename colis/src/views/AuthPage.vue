<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonButton } from '@ionic/vue';
import AuthForm from '@/components/AuthForm.vue';
import { AuthService } from '@/services/auth';
import { getFirebaseAuthErrorMessage } from '@/utils/authErrors';

const router = useRouter();
const isLogin = ref(true);
const erreur = ref('');
const isSubmitting = ref(false);
const isGoogleLoading = ref(false);
const isFacebookLoading = ref(false);

const toggleAuthMode = () => {
  if (isSubmitting.value || isGoogleLoading.value || isFacebookLoading.value) return;
  isLogin.value = !isLogin.value;
  erreur.value = '';
};

const handleEmailSubmit = async (payload: { nom?: string; email: string; password: string }) => {
  erreur.value = '';
  isSubmitting.value = true;
  try {
    if (isLogin.value) {
      await AuthService.loginEmail({ email: payload.email, password: payload.password });
    } else {
      await AuthService.signIn({
        email: payload.email,
        password: payload.password,
      });
    }
    router.replace('/home');
  } catch (e: any) {
    erreur.value = getFirebaseAuthErrorMessage(e, 'Erreur d’authentification');
  } finally {
    isSubmitting.value = false;
  }
};

const handleGoogleSubmit = async () => {
  erreur.value = '';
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

const handleFacebookSubmit = async () => {
  erreur.value = '';
  isFacebookLoading.value = true;
  try {
    await AuthService.loginFacebook();
    router.replace('/home');
  } catch (e: any) {
    erreur.value = getFirebaseAuthErrorMessage(e, 'Erreur de connexion');
  } finally {
    isFacebookLoading.value = false;
  }
};
</script>

<template>
  <ion-page>
    <ion-content class="auth-content ion-padding">
      <div class="auth-wrapper">
        <div class="auth-container">
          <AuthForm
            :is-login="isLogin"
            :erreur="erreur"
            :is-submitting="isSubmitting"
            :is-google-loading="isGoogleLoading"
            :is-facebook-loading="isFacebookLoading"
            @submit-email="handleEmailSubmit"
            @submit-google="handleGoogleSubmit"
            @submit-facebook="handleFacebookSubmit"
            @clear-error="erreur = ''"
          />

          <div class="switch-mode-box">
            <span class="switch-label">
              {{ isLogin ? 'Pas encore de compte ?' : 'Déjà inscrit ?' }}
            </span>
            <ion-button
              fill="clear"
              size="small"
              type="button"
              class="switch-btn"
              :disabled="isSubmitting || isGoogleLoading || isFacebookLoading"
              @click="toggleAuthMode"
            >
              {{ isLogin ? 'Créer un compte' : 'Se connecter' }}
            </ion-button>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.auth-content {
  --background: radial-gradient(circle at top left, rgba(177, 156, 217, 0.22), transparent 45%),
    radial-gradient(circle at bottom right, rgba(139, 92, 246, 0.16), transparent 52%),
    #0b0c12;
}

.auth-wrapper {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 0;
}

.auth-container {
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.switch-mode-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(24, 24, 37, 0.72);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(177, 156, 217, 0.18);
  border-radius: 16px;
  padding: 6px 12px;
}

.switch-label {
  font-size: 0.85rem;
  color: #a1a1b5;
}

.switch-btn {
  --color: #c4b5fd;
  --background-hover: rgba(177, 156, 217, 0.12);
  font-weight: 600;
  font-size: 0.85rem;
  text-transform: none;
  letter-spacing: 0;
}
</style>