import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../src/services/firebase';
import { View, ActivityIndicator } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';

export default function RootLayout() {
    const colorScheme = useColorScheme();
    const router = useRouter();
    const segments = useSegments();

    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [role, setRole] = useState<string | null>(null);

    // 🔐 escuta auth
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            setUser(u);

            if (u) {
                try {
                    const ref = doc(db, 'users', u.uid);
                    const snap = await getDoc(ref);

                    if (snap.exists()) {
                        const data = snap.data();
                        setRole(String(data.role || '').trim());
                    } else {
                        setRole(null);
                    }
                } catch (e) {
                    console.log('ERRO BUSCAR ROLE:', e);
                    setRole(null);
                }
            } else {
                setRole(null);
            }

            setLoading(false);
        });

        return () => unsub();
    }, []);

    // 🧭 controle global de rotas
    useEffect(() => {
        if (loading) return;

        const inAuthRoute =
            segments[0] === 'login' ||
            segments[0] === 'register' ||
            segments[0] === 'emailPendente';

        /* ============================
           🔒 NÃO LOGADO
        ============================ */
        if (!user && !inAuthRoute) {
            router.replace('/login');
            return;
        }

        /* ============================
           🔐 LOGADO, EMAIL NÃO VERIFICADO
           👉 Admin NÃO é bloqueado
        ============================ */
        if (user && !user.emailVerified && role !== 'admin') {
            if (segments[0] !== 'emailPendente') {
                router.replace('/emailPendente');
            }
            return;
        }

        /* ============================
           ✅ LOGADO, EMAIL OK OU ADMIN
        ============================ */
        if (user && role) {
            if (role === 'admin') {
                if (segments[0] !== '(admin)') {
                    router.replace('/(admin)/agendaDiaria');
                }
            } else {
                if (segments[0] !== '(tabs)') {
                    router.replace('/(tabs)');
                }
            }
        }

    }, [user, role, loading, segments]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack screenOptions={{ headerShown: false }}>

                {/* públicas */}
                <Stack.Screen name="login" />
                <Stack.Screen name="register" />
                <Stack.Screen name="emailPendente" />

                {/* privadas */}
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(admin)" />
                <Stack.Screen name="modal" />

            </Stack>

            <StatusBar style="auto" />
        </ThemeProvider>
    );
}
