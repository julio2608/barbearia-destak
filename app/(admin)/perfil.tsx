import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import { auth, db } from '../../src/services/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

type UserData = {
    nome?: string;
    telefone?: string;
    email?: string;
    role?: 'admin' | 'user';
};

export default function Perfil() {
    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState<UserData>({});

    const [nome, setNome] = useState('');
    const [telefone, setTelefone] = useState('');

    useEffect(() => {
        carregarPerfil();
    }, []);

    async function carregarPerfil() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            const ref = doc(db, 'users', user.uid);
            const snap = await getDoc(ref);

            if (snap.exists()) {
                const data = snap.data() as UserData;
                setUserData(data);
                setNome(data.nome || '');
                setTelefone(data.telefone || '');
            }
        } catch (e) {
            console.log('Erro ao carregar perfil:', e);
        } finally {
            setLoading(false);
        }
    }

    async function salvar() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            await updateDoc(doc(db, 'users', user.uid), {
                nome,
                telefone
            });

            Alert.alert('Sucesso', 'Perfil atualizado com sucesso!');
        } catch (e) {
            console.log('Erro ao salvar perfil:', e);
            Alert.alert('Erro', 'Não foi possível salvar os dados');
        }
    }

    function getRoleLabel() {
        if (userData.role === 'admin') return 'ADMINISTRADOR';
        return 'USUÁRIO';
    }

    function getRoleStyle() {
        if (userData.role === 'admin') return styles.roleAdmin;
        return styles.roleUser;
    }

    if (loading) {
        return (
            <View style={styles.loading}>
                <Text style={styles.loadingText}>Carregando perfil...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Meu Perfil</Text>
            <Text style={styles.subtitle}>Dados da conta</Text>

            <View style={styles.card}>
                <Ionicons name="person-circle-outline" size={80} color="#22c55e" />

                {/* BADGE ROLE */}
                <View style={[styles.roleBadge, getRoleStyle()]}>
                    <Text style={styles.roleText}>{getRoleLabel()}</Text>
                </View>

                <Text style={styles.email}>{auth.currentUser?.email}</Text>

                <TextInput
                    style={styles.input}
                    placeholder="Nome"
                    placeholderTextColor="#94a3b8"
                    value={nome}
                    onChangeText={setNome}
                />

                <TextInput
                    style={styles.input}
                    placeholder="Telefone"
                    placeholderTextColor="#94a3b8"
                    value={telefone}
                    onChangeText={setTelefone}
                />

                <TouchableOpacity style={styles.saveBtn} onPress={salvar}>
                    <Text style={styles.saveText}>Salvar alterações</Text>
                </TouchableOpacity>
            </View>
        </View>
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
        fontSize: 26,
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
        padding: 20,
        alignItems: 'center',
        gap: 12
    },
    email: {
        color: '#94a3b8',
        marginBottom: 10
    },
    input: {
        width: '100%',
        backgroundColor: '#020617',
        color: '#fff',
        borderRadius: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: '#1e293b'
    },
    saveBtn: {
        backgroundColor: '#22c55e',
        padding: 14,
        borderRadius: 12,
        marginTop: 10,
        width: '100%',
        alignItems: 'center'
    },
    saveText: {
        color: '#020617',
        fontWeight: 'bold'
    },

    /* ROLE BADGE */
    roleBadge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 20,
        marginBottom: 6
    },
    roleText: {
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1
    },
    roleAdmin: {
        backgroundColor: '#064e3b'
    },
    roleUser: {
        backgroundColor: '#1e3a8a'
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
