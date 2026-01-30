import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useEffect, useState } from 'react';
import { auth, db } from '../../src/services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type UserData = {
    nome?: string;
    telefone?: string;
    role?: 'admin' | 'user';
};

export default function Configuracao() {
    const router = useRouter();

    const [userData, setUserData] = useState<UserData>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        carregarUsuario();
    }, []);

    async function carregarUsuario() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            const ref = doc(db, 'users', user.uid);
            const snap = await getDoc(ref);

            if (snap.exists()) {
                setUserData(snap.data() as UserData);
            }
        } catch (e) {
            console.log('Erro ao carregar configuração:', e);
        } finally {
            setLoading(false);
        }
    }

    async function logout() {
        Alert.alert(
            'Sair',
            'Deseja realmente sair da sua conta?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sair',
                    style: 'destructive',
                    onPress: async () => {
                        await auth.signOut();
                        router.replace('/login');
                    }
                }
            ]
        );
    }

    if (loading) {
        return (
            <View style={styles.loading}>
                <Text style={styles.loadingText}>Carregando...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

            {/* HEADER */}
            <Text style={styles.title}>Configurações</Text>
            <Text style={styles.subtitle}>Conta e sistema</Text>

            {/* PERFIL */}
            <View style={styles.card}>
                <Ionicons name="person-circle-outline" size={42} color="#22c55e" />
                <View>
                    <Text style={styles.nome}>{userData.nome || 'Usuário'}</Text>
                    <Text style={styles.email}>{auth.currentUser?.email || ''}</Text>
                </View>
            </View>

            {/* MENU */}
            <View style={styles.menu}>

                {/* USER */}
                <TouchableOpacity
                    style={styles.item}
                    onPress={() => router.push('/(admin)/perfil')}
                >
                    <Ionicons name="person-outline" size={20} color="#fff" />
                    <Text style={styles.itemText}>Meu perfil</Text>
                </TouchableOpacity>

                {/* 🔐 ADMIN */}
                {userData.role === 'admin' && (
                    <>
                        <View style={styles.divider} />

                        <Text style={styles.adminLabel}>Administração</Text>

                        <TouchableOpacity
                            style={[styles.item, styles.adminItem]}
                            onPress={() => router.push('/(admin)/agendaDiaria')}
                        >
                            <Ionicons name="grid-outline" size={20} color="#22c55e" />
                            <Text style={styles.itemText}>Agenda diária</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.item, styles.adminItem]}
                            onPress={() => router.push('/(admin)/horarios')}
                        >
                            <Ionicons name="time-outline" size={20} color="#22c55e" />
                            <Text style={styles.itemText}>Configurar horários</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.item, styles.adminItem]}
                            onPress={() => router.push('/(admin)/servicos-admin')}
                        >
                            <Ionicons name="cut-outline" size={20} color="#22c55e" />
                            <Text style={styles.itemText}>Gerenciar serviços</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.item, styles.adminItem]}
                            onPress={() => router.push('/(admin)/clientes')}
                        >
                            <Ionicons name="people-outline" size={20} color="#22c55e" />
                            <Text style={styles.itemText}>Clientes</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.item, styles.adminItem]}
                            onPress={() => router.push('/(admin)/agendaControle')}
                        >
                            <Ionicons name="options-outline" size={20} color="#22c55e" />
                            <Text style={styles.itemText}>Controle da agenda</Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>

            {/* LOGOUT */}
            <TouchableOpacity style={styles.logout} onPress={logout}>
                <Ionicons name="log-out-outline" size={20} color="#fff" />
                <Text style={styles.logoutText}>Sair da conta</Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#020617'
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff'
    },
    subtitle: {
        fontSize: 13,
        color: '#94a3b8',
        marginBottom: 20
    },
    card: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20
    },
    nome: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff'
    },
    email: {
        fontSize: 12,
        color: '#94a3b8'
    },
    menu: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 10,
        gap: 6
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 12
    },
    adminItem: {
        backgroundColor: '#020617'
    },
    itemText: {
        color: '#fff',
        fontSize: 15
    },
    divider: {
        height: 1,
        backgroundColor: '#1e293b',
        marginVertical: 10
    },
    adminLabel: {
        fontSize: 12,
        color: '#22c55e',
        marginLeft: 6,
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: 1
    },
    logout: {
        marginTop: 20,
        backgroundColor: '#dc2626',
        padding: 14,
        borderRadius: 14,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10
    },
    logoutText: {
        color: '#fff',
        fontWeight: 'bold'
    },
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617'
    },
    loadingText: {
        color: '#94a3b8'
    }
});
