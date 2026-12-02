import { getApps, initializeApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: 'colis-fa1f9.firebaseapp.com',
  projectId: 'colis-fa1f9',
  storageBucket: 'colis-fa1f9.firebasestorage.app',
  messagingSenderId: '705327896250',
  appId: '1:705327896250:web:58537b31fcfb9e63699483',
  measurementId: 'G-GLS3Q0G0Q9',
};

export const firebaseApp = getApps()[0] ?? initializeApp(firebaseConfig);
