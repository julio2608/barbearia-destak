import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
    apiKey: "AIzaSyCVw4WET2rLrVN-ZovxxYR7MvDbZUuGke8",
    authDomain: "barbearia-destak-romario.firebaseapp.com",
    projectId: "barbearia-destak-romario",
    storageBucket: "barbearia-destak-romario.firebasestorage.app",
    messagingSenderId: "242472944374",
    appId: "1:242472944374:web:50d3a4bd15fc2e5fd8a2d7",
    measurementId: "G-1R84CHB888"
};

const app = initializeApp(firebaseConfig);

// 🔐 AUTH COM PERSISTÊNCIA REAL
let auth;

if (Platform.OS === 'web') {
    auth = getAuth(app); // web usa localStorage automático
} else {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage), // 📱 mobile persistente
    });
}

export { auth };

// 💾 Firestore
export const db = getFirestore(app);
