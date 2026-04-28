import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../../src/services/firebase';
import { collection, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { verificarAgenda } from '../../src/services/agendaStatus';

/* ================= CONFIG ================= */

async function carregarHorariosConfig(): Promise<string[]> {
    try {
        const ref = doc(db, 'config', 'horarios');
        const snap = await getDoc(ref);

        if (!snap.exists()) return [];

        const data = snap.data();
        if (!data.horarios || !Array.isArray(data.horarios)) return [];

        return data.horarios;
    } catch (e) {
        console.log('Erro carregar horarios:', e);
        return [];
    }
}

/* ================= COMPONENT ================= */

export default function Agendar() {
    const params = useLocalSearchParams();
    const router = useRouter();

    // 🔹 Parâmetros vindos das telas anteriores
    const serviceId = params.serviceId as string | undefined;
    const serviceName = params.serviceName as string | undefined;
    const duracao = params.duracao as string | undefined;
    const preco = params.preco as string | undefined;
    const dateParam = params.date as string | undefined;

    const [selectedDate, setSelectedDate] = useState<string>('');
    const [ocupados, setOcupados] = useState<string[]>([]);
    const [horarios, setHorarios] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    // agenda status
    const [agendaLiberada, setAgendaLiberada] = useState(true);
    const [mensagemAgenda, setMensagemAgenda] = useState<string | null>(null);

    /* ================= INIT ================= */

    useEffect(() => {
        if (dateParam) {
            setSelectedDate(dateParam);
        }
    }, [dateParam]);

    useEffect(() => {
        let unsubAgenda: any;

        async function start() {
            const h = await carregarHorariosConfig();
            setHorarios(h);

            const ref = doc(db, 'config', 'agenda');

            unsubAgenda = onSnapshot(ref, async (snap) => {
                if (!snap.exists()) return;

                const status = await verificarAgenda();

                if (!status.liberada) {
                    setAgendaLiberada(false);
                    setMensagemAgenda(
                        status.mensagem || 'Agenda fechada'
                    );
                } else {
                    setAgendaLiberada(true);
                    setMensagemAgenda(null);
                }

                setLoading(false);
            });
        }

        start();

        return () => {
            if (unsubAgenda) unsubAgenda();
        };
    }, []);

    /* ================= REALTIME ================= */

    useEffect(() => {
        if (!selectedDate || !agendaLiberada || horarios.length === 0) return;

        // 🔒 proteção de fluxo
        if (!serviceId || !serviceName || !duracao || !preco) {
            router.replace('/(tabs)/servicos');
            return;
        }

        setLoading(true);

        // listener realtime
        const unsub = onSnapshot(collection(db, 'slots'), (snap) => {
            const lockedTimes: string[] = [];

            snap.forEach(doc => {
                const id = doc.id; // YYYY-MM-DD_HH:mm
                if (id.startsWith(selectedDate)) {
                    const time = id.split('_')[1];
                    lockedTimes.push(time);
                }
            });

            setOcupados(lockedTimes);
            setLoading(false);
        });

        return () => unsub();

    }, [selectedDate, agendaLiberada, horarios]);

    /* ================= HELPERS ================= */

    function isHorarioPassado(time: string) {
        if (!selectedDate) return false;

        const now = new Date();
        const [year, month, day] = selectedDate.split('-').map(Number);
        const [hour, minute] = time.split(':').map(Number);

        const horarioDate = new Date(
            year,
            month - 1,
            day,
            hour,
            minute,
            0
        );

        return horarioDate < now;
    }

    function formatarDataBR(dateISO: string) {
        const [year, month, day] = dateISO.split('-').map(Number);
        const date = new Date(year, month - 1, day);

        return date.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function selecionarHorario(time: string) {
        if (!agendaLiberada) return;

        if (!serviceId || !serviceName || !duracao || !preco || !selectedDate) return;

        router.push({
            pathname: '/(tabs)/cliente',
            params: {
                serviceId,
                serviceName,
                duracao,
                preco,
                date: selectedDate,
                time
            }
        });
    }

    /* ================= UI ================= */

    function renderItem({ item }: { item: string }) {
        const ocupadoBanco = ocupados.includes(item);
        const ocupadoTempo = isHorarioPassado(item);
        const isOcupado = ocupadoBanco || ocupadoTempo;

        return (
            <TouchableOpacity
                disabled={isOcupado || !agendaLiberada}
                activeOpacity={0.85}
                onPress={() => selecionarHorario(item)}
                style={[
                    styles.horario,
                    (!agendaLiberada || isOcupado) ? styles.ocupado : styles.livre
                ]}
            >
                <Ionicons name="time-outline" size={18} color="#fff" />
                <Text style={styles.texto}>{item}</Text>
                <Text style={styles.status}>
                    {!agendaLiberada
                        ? "Agenda fechada"
                        : isOcupado
                            ? "Ocupado"
                            : "Disponível"}
                </Text>
            </TouchableOpacity>
        );
    }

    /* ================= BLOQUEIO GLOBAL ================= */

    if (!agendaLiberada) {
        return (
            <View style={styles.closedContainer}>
                <Ionicons name="lock-closed-outline" size={60} color="#ef4444" />
                <Text style={styles.closedTitle}>Agenda fechada</Text>
                <Text style={styles.closedText}>
                    {mensagemAgenda || 'Agendamentos indisponíveis no momento'}
                </Text>
            </View>
        );
    }

    if (loading) {
        return (
            <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>Carregando horários...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.titulo}>Escolha o horário</Text>
            <Text style={styles.subtitulo}>Atualização em tempo real</Text>

            <View style={styles.infoBox}>
                <Text style={styles.infoServico}>{serviceName}</Text>
                <Text style={styles.infoData}>
                    {formatarDataBR(selectedDate)}
                </Text>
            </View>

            <FlatList
                data={horarios}
                keyExtractor={(item) => item}
                renderItem={renderItem}
                numColumns={2}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 30 }}
            />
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
    titulo: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4
    },
    subtitulo: {
        fontSize: 14,
        color: '#94a3b8',
        marginBottom: 12
    },
    infoBox: {
        backgroundColor: '#0f172a',
        borderRadius: 14,
        padding: 12,
        marginBottom: 16
    },
    infoServico: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4
    },
    infoData: {
        fontSize: 13,
        color: '#94a3b8',
        textTransform: 'capitalize'
    },
    horario: {
        flex: 1,
        margin: 8,
        padding: 14,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6
    },
    livre: {
        backgroundColor: '#16a34a'
    },
    ocupado: {
        backgroundColor: '#dc2626'
    },
    texto: {
        fontSize: 18,
        color: '#fff',
        fontWeight: 'bold'
    },
    status: {
        fontSize: 11,
        color: '#fff'
    },
    loadingBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617'
    },
    loadingText: {
        color: '#94a3b8'
    },

    /* CLOSED */
    closedContainer: {
        flex: 1,
        backgroundColor: '#020617',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30
    },
    closedTitle: {
        color: '#ef4444',
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 16
    },
    closedText: {
        color: '#cbd5e1',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 10
    }
});
