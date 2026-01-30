import { initializeApp, getApps } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// ⚠️ MESMO config do firebase.ts
const firebaseConfig = {
    apiKey: "AIzaSyCVw4WET2rLrVN-ZovxxYR7MvDbZUuGke8",
    authDomain: "barbearia-destak-romario.firebaseapp.com",
    projectId: "barbearia-destak-romario",
    storageBucket: "barbearia-destak-romario.firebasestorage.app",
    messagingSenderId: "242472944374",
    appId: "1:242472944374:web:50d3a4bd15fc2e5fd8a2d7",
    measurementId: "G-1R84CHB888"
};

const SECONDARY_APP_NAME = 'SecondaryApp';

// 🔁 cria app secundário
const secondaryApp =
    getApps().find(app => app.name === SECONDARY_APP_NAME) ??
    initializeApp(firebaseConfig, SECONDARY_APP_NAME);

// 🔐 auth secundário
let secondaryAuth;

if (Platform.OS === 'web') {
    secondaryAuth = getAuth(secondaryApp);
} else {
    secondaryAuth = initializeAuth(secondaryApp, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
}

export { secondaryAuth };
