import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../src/services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Perfil() {
    const router = useRouter();

    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [telefone, setTelefone] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        carregarDados();
    }, []);

    async function carregarDados() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            // 🔹 Auth
            setEmail(user.email || '');

            // 🔹 Firestore
            const ref = doc(db, 'users', user.uid);
            const snap = await getDoc(ref);

            if (snap.exists()) {
                const data = snap.data();
                setNome(data.nome || '');
                setTelefone(data.telefone || '');
            }

        } catch (e) {
            console.log('Erro ao carregar perfil:', e);
        } finally {
            setLoading(false);
        }
    }

    function formatarTelefone(text: string) {
        const onlyNums = text.replace(/\D/g, '');

        if (onlyNums.length <= 10) {
            return onlyNums
                .replace(/^(\d{2})(\d)/, '($1) $2')
                .replace(/(\d{4})(\d)/, '$1-$2');
        }

        return onlyNums
            .replace(/^(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{5})(\d)/, '$1-$2');
    }

    async function salvar() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            if (!nome || !telefone) {
                Alert.alert('Atenção', 'Preencha nome e telefone');
                return;
            }

            setSaving(true);

            await setDoc(
                doc(db, 'users', user.uid),
                {
                    nome,
                    telefone,
                    email: user.email,
                    updatedAt: new Date()
                },
                { merge: true }
            );

            Alert.alert('Sucesso', 'Dados atualizados com sucesso!');
        } catch (e) {
            console.log('Erro ao salvar perfil:', e);
            Alert.alert('Erro', 'Erro ao salvar dados');
        } finally {
            setSaving(false);
        }
    }

    async function logout() {
        Alert.alert(
            'Sair da conta',
            'Deseja realmente sair?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sair',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await signOut(auth);
                            router.replace('/login');
                        } catch (e) {
                            Alert.alert('Erro', 'Erro ao sair');
                        }
                    }
                }
            ]
        );
    }

    if (loading) {
        return (
            <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>Carregando perfil...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Minha conta</Text>
            <Text style={styles.subtitle}>Gerencie seus dados</Text>

            <View style={styles.card}>

                <View style={styles.inputBox}>
                    <Ionicons name="person-outline" size={18} color="#94a3b8" />
                    <TextInput
                        style={styles.input}
                        placeholder="Nome completo"
                        placeholderTextColor="#64748b"
                        value={nome}
                        onChangeText={setNome}
                    />
                </View>

                <View style={styles.inputBox}>
                    <Ionicons name="mail-outline" size={18} color="#94a3b8" />
                    <TextInput
                        style={styles.input}
                        placeholder="Email"
                        placeholderTextColor="#64748b"
                        value={email}
                        editable={false}
                    />
                </View>

                <View style={styles.inputBox}>
                    <Ionicons name="call-outline" size={18} color="#94a3b8" />
                    <TextInput
                        style={styles.input}
                        placeholder="Telefone"
                        placeholderTextColor="#64748b"
                        value={telefone}
                        onChangeText={(t) => setTelefone(formatarTelefone(t))}
                        keyboardType="phone-pad"
                        maxLength={15}
                    />
                </View>

            </View>

            <TouchableOpacity
                style={[styles.botaoSalvar, saving && { opacity: 0.6 }]}
                onPress={salvar}
                disabled={saving}
            >
                <Text style={styles.textoSalvar}>
                    {saving ? 'Salvando...' : 'Salvar alterações'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.botaoLogout} onPress={logout}>
                <Ionicons name="log-out-outline" size={18} color="#fff" />
                <Text style={styles.textoLogout}>Sair da conta</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#020617'
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4
    },
    subtitle: {
        fontSize: 14,
        color: '#94a3b8',
        marginBottom: 20
    },
    card: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        gap: 12
    },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#020617',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 10
    },
    input: {
        flex: 1,
        color: '#fff',
        fontSize: 15
    },
    botaoSalvar: {
        backgroundColor: '#16a34a',
        padding: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginBottom: 14
    },
    textoSalvar: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    botaoLogout: {
        flexDirection: 'row',
        gap: 8,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 14,
        borderRadius: 14,
        backgroundColor: '#dc2626'
    },
    textoLogout: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15
    },
    loadingBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617'
    },
    loadingText: {
        color: '#94a3b8'
    }
});
