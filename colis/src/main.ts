import { IonicVue } from '@ionic/vue';
import { createApp } from 'vue';

import App from './App.vue';
import { firebaseApp } from './firebase';
import router from './router';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import '@ionic/vue/css/palettes/dark.always.css'; */
/* @import '@ionic/vue/css/palettes/dark.class.css'; */
import '@ionic/vue/css/palettes/dark.system.css';

/* Theme variables */
import './theme/variables.css';

import { FirebaseFirestore } from "@capacitor-firebase/firestore";
import { initAuthListener } from './services/auth.js';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// Initialize Firebase before starting auth and Firestore listeners.
void firebaseApp;
// const analytics = getAnalytics(app);
const app = createApp(App).use(IonicVue).use(router);

Promise.all([router.isReady(), initAuthListener()]).then(() => {
  app.mount('#app');
});

// Import the functions you need from the SDKs you need
// import { initializeApp } from "firebase/app";
