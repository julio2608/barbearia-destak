import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, RefreshControl } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { auth, db } from '../../src/services/firebase';
import {
    collection,
    query,
    where,
    getDocs,
    deleteDoc,
    doc
} from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type Marcacao = {
    id: string;
    serviceName: string;
    date: string;   // YYYY-MM-DD
    time: string;   // HH:mm
    clientName: string;
    clientPhone: string;
    clientId: string;
};

export default function Marcacoes() {
    const [marcacoes, setMarcacoes] = useState<Marcacao[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false); // 🔄 pull refresh
    const router = useRouter();

    useEffect(() => {
        carregarMarcacoes();
    }, []);

    const carregarMarcacoes = useCallback(async () => {
        try {
            const user = auth.currentUser;
            if (!user) return;

            const q = query(
                collection(db, 'appointments'),
                where('clientId', '==', user.uid)
            );

            const snap = await getDocs(q);

            const list: Marcacao[] = [];
            const now = new Date();

            for (const d of snap.docs) {
                const data = d.data() as any;

                const [year, month, day] = data.date.split('-').map(Number);
                const [hour, minute] = data.time.split(':').map(Number);

                const appointmentDate = new Date(
                    year,
                    month - 1,
                    day,
                    hour,
                    minute,
                    0
                );

                // 🔥 vencido → remove appointment + slot
                if (appointmentDate < now) {
                    const slotId = `${data.date}_${data.time}`;

                    await deleteDoc(doc(db, 'appointments', d.id));
                    await deleteDoc(doc(db, 'slots', slotId));

                    continue;
                }

                list.push({
                    id: d.id,
                    ...data
                });
            }

            // ordenar por data/hora
            list.sort((a, b) => {
                const da = new Date(`${a.date}T${a.time}`);
                const dbb = new Date(`${b.date}T${b.time}`);
                return da.getTime() - dbb.getTime();
            });

            setMarcacoes(list);

        } catch (e) {
            console.log('Erro ao buscar marcações:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // 🔄 pull to refresh handler
    const onRefresh = useCallback(() => {
        setRefreshing(true);
        carregarMarcacoes();
    }, [carregarMarcacoes]);

    function formatarDataBR(dateISO: string) {
        const [year, month, day] = dateISO.split('-').map(Number);
        const date = new Date(year, month - 1, day);

        return date.toLocaleDateString('pt-BR', {
            weekday: 'short',
            day: '2-digit',
            month: 'long'
        });
    }

    async function excluir(m: Marcacao) {
        Alert.alert(
            'Cancelar agendamento',
            'Deseja realmente cancelar esta marcação?',
            [
                { text: 'Não', style: 'cancel' },
                {
                    text: 'Sim',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const slotId = `${m.date}_${m.time}`;

                            await deleteDoc(doc(db, 'appointments', m.id));
                            await deleteDoc(doc(db, 'slots', slotId));

                            setMarcacoes(prev =>
                                prev.filter(item => item.id !== m.id)
                            );

                        } catch (e) {
                            Alert.alert('Erro', 'Erro ao excluir marcação');
                        }
                    }
                }
            ]
        );
    }

    function editar(m: Marcacao) {
        const slotId = `${m.date}_${m.time}`;
        deleteDoc(doc(db, 'slots', slotId)).catch(() => { });

        router.replace('/(tabs)/servicos');
    }

    if (loading) {
        return (
            <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>Carregando marcações...</Text>
            </View>
        );
    }

    if (marcacoes.length === 0) {
        return (
            <View style={styles.vazio}>
                <Ionicons name="calendar-outline" size={48} color="#334155" />
                <Text style={styles.vazioTitulo}>Nenhuma marcação</Text>
                <Text style={styles.vazioTexto}>
                    Você não possui agendamentos futuros
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Minhas marcações</Text>
            <Text style={styles.subtitle}>Agendamentos futuros</Text>

            <FlatList
                data={marcacoes}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingBottom: 20 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#16a34a"
                        colors={['#16a34a']}
                    />
                }
                renderItem={({ item }) => (
                    <View style={styles.card}>

                        <View style={styles.left}>
                            <Text style={styles.servico}>{item.serviceName}</Text>

                            <View style={styles.linha}>
                                <Ionicons name="calendar-outline" size={14} color="#94a3b8" />
                                <Text style={styles.texto}>
                                    {formatarDataBR(item.date)}
                                </Text>
                            </View>

                            <View style={styles.linha}>
                                <Ionicons name="time-outline" size={14} color="#94a3b8" />
                                <Text style={styles.texto}>{item.time}</Text>
                            </View>
                        </View>

                        <View style={styles.acoes}>
                            <TouchableOpacity onPress={() => editar(item)} style={styles.botaoIcon}>
                                <Ionicons name="create-outline" size={20} color="#2563eb" />
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => excluir(item)} style={styles.botaoIcon}>
                                <Ionicons name="trash-outline" size={20} color="#dc2626" />
                            </TouchableOpacity>
                        </View>

                    </View>
                )}
            />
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
        marginBottom: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    left: {
        flex: 1
    },
    servico: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 6
    },
    linha: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 2
    },
    texto: {
        fontSize: 13,
        color: '#cbd5f5'
    },
    acoes: {
        flexDirection: 'row',
        gap: 10
    },
    botaoIcon: {
        backgroundColor: '#020617',
        padding: 10,
        borderRadius: 10
    },
    vazio: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617',
        padding: 20
    },
    vazioTitulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 12
    },
    vazioTexto: {
        fontSize: 14,
        color: '#94a3b8',
        marginTop: 6,
        textAlign: 'center'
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
