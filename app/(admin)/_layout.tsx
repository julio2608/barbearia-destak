import { Tabs, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../../src/services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

export default function AdminLayout() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.replace('/login');
                return;
            }

            try {
                const ref = doc(db, 'users', user.uid);
                const snap = await getDoc(ref);

                if (!snap.exists()) {
                    router.replace('/login');
                    return;
                }

                const data = snap.data();

                // 🔐 valida admin
                if (String(data.role).trim() !== 'admin') {
                    router.replace('/(tabs)');
                    return;
                }

                setAuthorized(true);

            } catch (e) {
                console.log('Erro ao validar admin:', e);
                router.replace('/login');
            } finally {
                setLoading(false);
            }
        });

        return () => unsub();
    }, []);

    if (loading || !authorized) {
        return (
            <View style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: '#020617'
            }}>
                <ActivityIndicator size="large" color="#16a34a" />
            </View>
        );
    }

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#16a34a',
                tabBarInactiveTintColor: '#94a3b8',
                tabBarStyle: {
                    backgroundColor: '#020617',
                    borderTopColor: '#020617',
                    height: 64,
                    paddingBottom: 6
                }
            }}
        >

            {/* ================= VISÍVEIS ================= */}

            {/* AGENDA SEMANAL */}
            <Tabs.Screen
                name="agendaSemana"
                options={{
                    title: 'Agenda',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="calendar-number-outline" color={color} size={size} />
                    ),
                }}
            />

            {/* BLOQUEIOS */}
            <Tabs.Screen
                name="bloqueios"
                options={{
                    title: 'Bloqueios',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="lock-closed-outline" color={color} size={size} />
                    ),
                }}
            />

            {/* DASHBOARD */}
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: 'Dashboard',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="stats-chart-outline" color={color} size={size} />
                    ),
                }}
            />

            {/* 💸 GASTOS */}
            <Tabs.Screen
                name="lancamento-gastos"
                options={{
                    title: 'Gastos',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="remove-circle-outline" color={color} size={size} />
                    ),
                }}
            />

            {/* CONFIGURAÇÃO */}
            <Tabs.Screen
                name="configuracao"
                options={{
                    title: 'Config',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="settings-outline" color={color} size={size} />
                    ),
                }}
            />

            {/* ================= OCULTOS ================= */}
            {/* existem no projeto, mas não aparecem na barra */}

            <Tabs.Screen name="agendaDiaria" options={{ href: null }} />
            <Tabs.Screen name="horarios" options={{ href: null }} />
            <Tabs.Screen name="clientes" options={{ href: null }} />
            <Tabs.Screen name="servicos-admin" options={{ href: null }} />
            <Tabs.Screen name="agendaControle" options={{ href: null }} />
            <Tabs.Screen name="perfil" options={{ href: null }} />

        </Tabs>
    );
}
