import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'jack-smiley-webstie',
  appId: '1:676886752334:web:36bfa152bcb920e81ee71f',
  storageBucket: 'jack-smiley-webstie.firebasestorage.app',
  apiKey: 'AIzaSyBA6vCuDn04pFVW2oVHhmh0RJ3SbgL-ugA',
  authDomain: 'jack-smiley-webstie.firebaseapp.com',
  messagingSenderId: '676886752334',
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
