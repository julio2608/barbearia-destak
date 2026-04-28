import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import {
    collection,
    query,
    where,
    doc,
    deleteDoc,
    setDoc,
    onSnapshot,
    getDocs,
    getDoc
} from 'firebase/firestore';
import { db } from '../../src/services/firebase';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';

/* ================= CONFIG FIRESTORE ================= */

async function carregarHorariosConfig(): Promise<string[]> {
    try {
        const ref = doc(db, 'config', 'horarios');
        const snap = await getDoc(ref);

        if (!snap.exists()) return [];

        const data = snap.data();
        if (!data.horarios || !Array.isArray(data.horarios)) return [];

        return data.horarios;
    } catch (e) {
        console.log('Erro ao carregar horários:', e);
        return [];
    }
}

/* ================= TIPOS ================= */

type SlotStatus = 'livre' | 'ocupado' | 'bloqueado';

type AgendaItem = {
    time: string;
    status: SlotStatus;
    appointmentId?: string;
    clientName?: string;
    serviceName?: string;
    blockReason?: string;
};

export default function AgendaDiaria() {
    const hoje = new Date().toISOString().split('T')[0];

    const [dataSelecionada, setDataSelecionada] = useState<string>(hoje);
    const [agenda, setAgenda] = useState<AgendaItem[]>([]);
    const [showCalendar, setShowCalendar] = useState(false);
    const [horarios, setHorarios] = useState<string[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    /* NOVOS STATES */
    const [agendaAberta, setAgendaAberta] = useState(true);
    const [diasSemanaConfig, setDiasSemanaConfig] = useState<Record<number, boolean>>({});
    const [periodoInicio, setPeriodoInicio] = useState<string | null>(null);
    const [periodoFim, setPeriodoFim] = useState<string | null>(null);

    /* ================= INIT ================= */

    useEffect(() => {
        let unsubConfig: any;

        async function start() {
            const h = await carregarHorariosConfig();
            console.log('HORARIOS CONFIG:', h);

            setHorarios(h);

            unsubConfig = carregarConfigAgenda();
        }

        start();

        return () => {
            if (unsubConfig) unsubConfig();
        };
    }, []);

    function carregarConfigAgenda() {
        const ref = doc(db, 'config', 'agenda');

        return onSnapshot(ref, (snap) => {
            if (!snap.exists()) return;

            const data = snap.data();

            setAgendaAberta(!!data.aberta);
            setDiasSemanaConfig(data.diasSemana || {});

            if (data.periodo) {
                setPeriodoInicio(data.periodo.inicio || null);
                setPeriodoFim(data.periodo.fim || null);

                const hojeAtual = new Date().toISOString().split('T')[0];

                if (
                    hojeAtual < data.periodo.inicio ||
                    hojeAtual > data.periodo.fim
                ) {
                    setDataSelecionada(data.periodo.inicio);
                }
            } else {
                setPeriodoInicio(null);
                setPeriodoFim(null);
            }

            console.log("CONFIG DIARIA REALTIME:", data);
        });
    }

    async function onRefresh() {
        try {
            setRefreshing(true);

            const h = await carregarHorariosConfig();
            setHorarios(h);

            console.log("Agenda atualizada manualmente");

        } catch (e) {
            console.log("Erro ao atualizar agenda:", e);
        } finally {
            setRefreshing(false);
        }
    }
  

    /* ================= VALIDAÇÃO ================= */

    function isDiaPermitido(dateISO: string): boolean {

        // agenda fechada manualmente
        if (!agendaAberta) {
            return false;
        }

        const [y, m, d] = dateISO.split('-').map(Number);
        const dataAtual = new Date(y, m - 1, d);

        // valida dia da semana
        const diaSemana = dataAtual.getDay();

        if (diasSemanaConfig[diaSemana] !== true) {
            return false;
        }

        // valida período
        if (periodoInicio && periodoFim) {
            const inicio = new Date(periodoInicio + 'T00:00:00');
            const fim = new Date(periodoFim + 'T23:59:59');

            if (dataAtual < inicio || dataAtual > fim) {
                return false;
            }
        }

        return true;
    }
    /* ================= REALTIME ================= */

    useEffect(() => {
        if (horarios.length === 0) return;

        const q = query(
            collection(db, 'appointments'),
            where('date', '==', dataSelecionada)
        );

        const unsubAppointments = onSnapshot(q, async (snap) => {
            await montarAgenda(snap);
        });

        const unsubSlots = onSnapshot(
            collection(db, 'slots'),
            async () => {
                const snap = await getDocs(q);
                await montarAgenda(snap);
            }
        );

        return () => {
            unsubAppointments();
            unsubSlots();
        };
    }, [dataSelecionada, horarios]);

    /* ================= BUILD AGENDA ================= */

    async function montarAgenda(snap: any) {
        try {
            const appointmentsMap: Record<string, any> = {};

            snap.forEach((d: any) => {
                const data = d.data();
                appointmentsMap[data.time] = {
                    id: d.id,
                    ...data
                };
            });

            const slotsSnap = await getDocs(collection(db, 'slots'));
            const slotsMap: Record<string, any> = {};

            slotsSnap.forEach(s => {
                const id = s.id; // YYYY-MM-DD_HH:mm
                if (id.startsWith(dataSelecionada)) {
                    const time = id.split('_')[1];
                    slotsMap[time] = s.data();
                }
            });

            const diaPermitido = isDiaPermitido(dataSelecionada);

            const list: AgendaItem[] = horarios.map(time => {

                // agenda fechada → tudo bloqueado visualmente
                if (!diaPermitido) {
                    return {
                        time,
                        status: 'bloqueado',
                        blockReason: 'Agenda fechada'
                    };
                }

                if (slotsMap[time]?.type === 'block') {
                    return {
                        time,
                        status: 'bloqueado',
                        blockReason: slotsMap[time].reason || 'Bloqueado'
                    };
                }

                if (appointmentsMap[time]) {
                    return {
                        time,
                        status: 'ocupado',
                        appointmentId: appointmentsMap[time].id,
                        clientName: appointmentsMap[time].clientName,
                        serviceName: appointmentsMap[time].serviceName
                    };
                }

                return {
                    time,
                    status: 'livre'
                };
            });

            setAgenda(list);

        } catch (e) {
            console.log('Erro montar agenda:', e);
        }
    }

    /* ================= AÇÕES ================= */

    async function bloquear(time: string) {
        Alert.prompt(
            'Bloquear horário',
            'Informe o motivo:',
            async (reason) => {
                const slotId = `${dataSelecionada}_${time}`;
                await setDoc(doc(db, 'slots', slotId), {
                    type: 'block',
                    reason: reason || 'Bloqueado',
                    createdAt: new Date()
                });
            }
        );
    }

    async function desbloquear(time: string) {
        const slotId = `${dataSelecionada}_${time}`;
        await deleteDoc(doc(db, 'slots', slotId));
    }

    async function cancelar(item: AgendaItem) {
        if (!item.appointmentId) return;

        Alert.alert('Cancelar', 'Deseja cancelar este horário?', [
            { text: 'Não', style: 'cancel' },
            {
                text: 'Sim',
                style: 'destructive',
                onPress: async () => {
                    await deleteDoc(doc(db, 'appointments', item.appointmentId!));
                    const slotId = `${dataSelecionada}_${item.time}`;
                    await deleteDoc(doc(db, 'slots', slotId));
                }
            }
        ]);
    }

    /* ================= UI ================= */

    function formatarDataBR(dateISO: string) {
        const [y, m, d] = dateISO.split('-').map(Number);
        const date = new Date(y, m - 1, d);

        return date.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function renderItem({ item }: { item: AgendaItem }) {
        return (
            <View style={[
                styles.card,
                item.status === 'livre' && styles.livre,
                item.status === 'ocupado' && styles.ocupado,
                item.status === 'bloqueado' && styles.bloqueado
            ]}>
                <View style={styles.left}>
                    <Text style={styles.time}>{item.time}</Text>

                    {item.status === 'ocupado' && (
                        <>
                            <Text style={styles.client}>{item.clientName}</Text>
                            <Text style={styles.service}>{item.serviceName}</Text>
                        </>
                    )}

                    {item.status === 'bloqueado' && (
                        <Text style={styles.blockText}>{item.blockReason}</Text>
                    )}

                    {item.status === 'livre' && (
                        <Text style={styles.freeText}>Disponível</Text>
                    )}
                </View>

                <View style={styles.actions}>
                    {item.status === 'livre' && (
                        <TouchableOpacity onPress={() => bloquear(item.time)}>
                            <Ionicons name="lock-closed-outline" size={22} color="#dc2626" />
                        </TouchableOpacity>
                    )}

                    {item.status === 'bloqueado' && (
                        <TouchableOpacity onPress={() => desbloquear(item.time)}>
                            <Ionicons name="lock-open-outline" size={22} color="#16a34a" />
                        </TouchableOpacity>
                    )}

                    {item.status === 'ocupado' && (
                        <TouchableOpacity onPress={() => cancelar(item)}>
                            <Ionicons name="trash-outline" size={22} color="#dc2626" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Agenda da Barbearia</Text>
                    <Text style={styles.subtitle}>{formatarDataBR(dataSelecionada)}</Text>
                </View>

                <TouchableOpacity onPress={() => setShowCalendar(!showCalendar)}>
                    <Ionicons name="calendar-outline" size={26} color="#fff" />
                </TouchableOpacity>
            </View>

            {showCalendar && (
                <View style={styles.calendarBox}>
                    <Calendar
                        onDayPress={(day) => {

                            if (!isDiaPermitido(day.dateString)) {
                                Alert.alert(
                                    "Agenda fechada",
                                    "Esta data está fora do período permitido."
                                );
                                return;
                            }

                            setDataSelecionada(day.dateString);
                            setShowCalendar(false);
                        }}
                        markedDates={{
                            [dataSelecionada]: { selected: true, selectedColor: '#16a34a' }
                        }}
                        minDate={periodoInicio || hoje}
                        maxDate={periodoFim || undefined}
                        theme={{
                            calendarBackground: '#0f172a',
                            dayTextColor: '#fff',
                            monthTextColor: '#fff',
                            arrowColor: '#16a34a',
                            selectedDayBackgroundColor: '#16a34a',
                            todayTextColor: '#22c55e'
                        }}
                    />
                </View>
            )}

            <FlatList
                data={agenda}
                keyExtractor={(item) => item.time}
                renderItem={renderItem}
                contentContainerStyle={{ paddingBottom: 30 }}
                showsVerticalScrollIndicator={false}
                refreshing={refreshing}
                onRefresh={onRefresh}
            />
        </View>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#020617' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 13, color: '#94a3b8', textTransform: 'capitalize' },
    calendarBox: { backgroundColor: '#0f172a', borderRadius: 16, padding: 8, marginBottom: 16 },

    card: { borderRadius: 16, padding: 14, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    livre: { backgroundColor: '#052e16' },
    ocupado: { backgroundColor: '#1e293b' },
    bloqueado: { backgroundColor: '#3f1d1d' },

    left: { flex: 1 },
    time: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
    client: { fontSize: 14, color: '#e5e7eb', marginTop: 4 },
    service: { fontSize: 12, color: '#94a3b8' },

    freeText: { fontSize: 13, color: '#86efac', marginTop: 4 },
    blockText: { fontSize: 13, color: '#fca5a5', marginTop: 4, fontWeight: '600' },

    actions: { flexDirection: 'row', gap: 14 }
});
