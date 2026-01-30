import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import { auth, db } from '../../src/services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Cliente() {
    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [telefone, setTelefone] = useState('');
    const [loading, setLoading] = useState(true);

    const router = useRouter();
    const params = useLocalSearchParams();

    // 🔹 dados do fluxo
    const serviceId = params.serviceId as string | undefined;
    const serviceName = params.serviceName as string | undefined;
    const duracao = params.duracao as string | undefined;
    const preco = params.preco as string | undefined;
    const date = params.date as string | undefined;
    const time = params.time as string | undefined;

    useEffect(() => {
        carregarDados();
    }, []);

    async function carregarDados() {
        try {
            const user = auth.currentUser;
            if (!user) return;

            setEmail(user.email || '');

            const ref = doc(db, 'users', user.uid);
            const snap = await getDoc(ref);

            if (snap.exists()) {
                const data = snap.data();
                setNome(data.nome || '');
                setTelefone(data.telefone || '');
            }

        } catch (e) {
            console.log('Erro ao carregar dados:', e);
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

            // 🔒 validação real
            if (!nome || !telefone) {
                Alert.alert('Atenção', 'Preencha nome e telefone');
                return;
            }

            if (!serviceId || !serviceName || !date || !time || !duracao || !preco) {
                Alert.alert(
                    'Fluxo inválido',
                    'Dados do agendamento não encontrados. Reinicie o processo.'
                );
                router.replace('/(tabs)/servicos');
                return;
            }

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

            // ✅ navegação com querystring segura
            router.replace(
                `/(tabs)/confirmar?serviceId=${encodeURIComponent(serviceId)}&serviceName=${encodeURIComponent(serviceName)}&duracao=${encodeURIComponent(duracao)}&preco=${encodeURIComponent(preco)}&date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}&clientName=${encodeURIComponent(nome)}&clientPhone=${encodeURIComponent(telefone)}`
            );

        } catch (e) {
            console.log('Erro ao salvar:', e);
            Alert.alert('Erro', 'Erro ao salvar dados');
        }
    }

    if (loading) {
        return (
            <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>Carregando dados...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Seus dados</Text>
            <Text style={styles.subtitle}>Confirme suas informações</Text>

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

            <TouchableOpacity style={styles.botao} onPress={salvar}>
                <Text style={styles.botaoTexto}>Continuar</Text>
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
        marginBottom: 20
    },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#020617',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
        gap: 10
    },
    input: {
        flex: 1,
        color: '#fff',
        fontSize: 15
    },
    botao: {
        backgroundColor: '#16a34a',
        padding: 16,
        borderRadius: 14,
        alignItems: 'center'
    },
    botaoTexto: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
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
