import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput, Platform, RefreshControl } from 'react-native';
import { useEffect, useState } from 'react';
import { db } from '../../src/services/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc, query, where, getDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

/* ================= CONFIG ================= */

const MOTIVOS_PADRAO = ['Almoço', 'Férias', 'Manutenção', 'Reunião', 'Evento', 'Cliente', 'Outro'];

/* ================= TYPES ================= */

type Block = {
    id: string;
    date: string;
    time: string;
    reason?: string;
    type: 'block' | 'appointment';
    appointmentId?: string;
};

/* ================= FIRESTORE ================= */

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

/* ================= COMPONENT ================= */

export default function Bloqueios() {
    const [date, setDate] = useState<Date>(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [motivo, setMotivo] = useState<string>('');
    const [motivoOutro, setMotivoOutro] = useState('');
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [horarios, setHorarios] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    /* ================= INIT ================= */

    useEffect(() => {
        init();
    }, []);

    async function init() {
        const h = await carregarHorariosConfig();
        setHorarios(h);
        if (date) carregarBloqueios(h);
    }

    useEffect(() => {
        if (date && horarios.length > 0) carregarBloqueios(horarios);
    }, [date, horarios]);

    function formatISO(d: Date) {
        return d.toISOString().split('T')[0];
    }

    /* ================= LOAD ================= */

    async function carregarBloqueios(hList = horarios) {
        if (!date) return;

        try {
            setLoading(true);
            const dateISO = formatISO(date);
            const list: Block[] = [];

            // BLOQUEIOS
            const slotsSnap = await getDocs(collection(db, 'slots'));
            slotsSnap.forEach(d => {
                const data = d.data() as any;
                if (data.type === 'block') {
                    const [dDate, dTime] = d.id.split('_');
                    if (dDate === dateISO) {
                        list.push({ id: d.id, date: dDate, time: dTime, reason: data.reason, type: 'block' });
                    }
                }
            });

            // AGENDAMENTOS
            const q = query(collection(db, 'appointments'), where('date', '==', dateISO));
            const appSnap = await getDocs(q);
            appSnap.forEach(d => {
                const data = d.data() as any;
                list.push({
                    id: `${data.date}_${data.time}`,
                    date: data.date,
                    time: data.time,
                    reason: data.clientName,
                    type: 'appointment',
                    appointmentId: d.id
                });
            });

            setBlocks(list);
        } catch (e) {
            console.log('Erro bloqueios:', e);
        } finally {
            setLoading(false);
        }
    }

    function isBlocked(time: string) {
        if (!date) return null;
        const dateISO = formatISO(date);
        return blocks.find(b => b.date === dateISO && b.time === time);
    }

    /* ================= ACTIONS ================= */

    async function bloquear(time: string) {
        if (!date) return Alert.alert('Erro', 'Selecione a data');
        if (!motivo) return Alert.alert('Erro', 'Selecione um motivo');

        if ((motivo === 'Outro' || motivo === 'Cliente') && !motivoOutro)
            return Alert.alert('Erro', 'Informe o motivo / nome do cliente');

        const finalMotivo = (motivo === 'Outro' || motivo === 'Cliente') ? motivoOutro : motivo;
        const dateISO = formatISO(date);
        const slotId = `${dateISO}_${time}`;

        try {
            await setDoc(doc(db, 'slots', slotId), {
                booked: true,
                type: 'block',
                reason: finalMotivo,
                createdAt: new Date()
            });

            setMotivo('');
            setMotivoOutro('');
            carregarBloqueios();
        } catch {
            Alert.alert('Erro', 'Erro ao bloquear horário');
        }
    }

    function abrirMenu(item: Block) {
        if (item.type === 'block') {
            Alert.alert('Bloqueio', `Motivo: ${item.reason}`, [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Desbloquear',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteDoc(doc(db, 'slots', item.id));
                        carregarBloqueios();
                    }
                }
            ]);
        }

        if (item.type === 'appointment') {
            Alert.alert('Agendamento', `Cliente: ${item.reason}`, [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Cancelar agendamento',
                    style: 'destructive',
                    onPress: async () => {
                        if (item.appointmentId) {
                            await deleteDoc(doc(db, 'appointments', item.appointmentId));
                        }
                        await deleteDoc(doc(db, 'slots', item.id));
                        carregarBloqueios();
                    }
                }
            ]);
        }
    }

    const onRefresh = async () => {
        setRefreshing(true);
        await carregarBloqueios();
        setRefreshing(false);
    };

    /* ================= UI ================= */

    return (
        <View style={styles.container}>

            <Text style={styles.title}>Bloqueios administrativos</Text>
            <Text style={styles.subtitle}>Controle total da agenda</Text>

            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
                <Ionicons name="calendar-outline" size={20} color="#fff" />
                <Text style={styles.dateText}>{date.toLocaleDateString('pt-BR')}</Text>
            </TouchableOpacity>

            {showPicker && (
                <DateTimePicker
                    value={date}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'inline' : 'default'}
                    onChange={(_, selected) => {
                        setShowPicker(false);
                        if (selected) setDate(selected);
                    }}
                />
            )}

            <Text style={styles.sectionTitle}>Motivo do bloqueio</Text>

            <View style={styles.motivosContainer}>
                {MOTIVOS_PADRAO.map(m => (
                    <TouchableOpacity
                        key={m}
                        style={[styles.motivoBtn, motivo === m && styles.motivoBtnActive]}
                        onPress={() => setMotivo(m)}
                    >
                        <Text style={[styles.motivoText, motivo === m && styles.motivoTextActive]}>{m}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {(motivo === 'Outro' || motivo === 'Cliente') && (
                <TextInput
                    style={styles.input}
                    placeholder={motivo === 'Cliente' ? 'Nome do cliente' : 'Digite o motivo'}
                    placeholderTextColor="#94a3b8"
                    value={motivoOutro}
                    onChangeText={setMotivoOutro}
                />
            )}

            <Text style={styles.sectionTitle}>Horários</Text>

            <FlatList
                data={horarios}
                keyExtractor={item => item}
                numColumns={3}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                renderItem={({ item }) => {
                    const block = isBlocked(item);
                    const blocked = !!block;

                    return (
                        <TouchableOpacity
                            style={[styles.timeBtn, blocked ? styles.timeBlocked : styles.timeFree]}
                            onPress={() => {
                                if (!blocked) bloquear(item);
                                if (blocked && block) abrirMenu(block);
                            }}
                        >
                            <Text style={styles.timeText}>{item}</Text>
                            {blocked && <Text style={styles.blockLabel}>{block?.reason}</Text>}
                        </TouchableOpacity>
                    );
                }}
            />

        </View>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#020617' },
    title: { fontSize: 26, fontWeight: 'bold', color: '#f8fafc' },
    subtitle: { fontSize: 14, color: '#cbd5e1', marginBottom: 16 },

    dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#0f172a', padding: 14, borderRadius: 12, marginBottom: 14 },
    dateText: { color: '#f8fafc', fontWeight: '600' },

    sectionTitle: { color: '#e2e8f0', fontWeight: 'bold', marginBottom: 10, marginTop: 10 },

    motivosContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
    motivoBtn: { backgroundColor: '#0f172a', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: '#1e293b' },
    motivoBtnActive: { backgroundColor: '#2563eb', borderColor: '#3b82f6' },
    motivoText: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
    motivoTextActive: { color: '#fff' },

    input: { backgroundColor: '#0f172a', borderRadius: 10, padding: 12, color: '#fff', marginBottom: 10 },

    timeBtn: { padding: 10, margin: 6, borderRadius: 12, alignItems: 'center', flex: 1, borderWidth: 1 },
    timeFree: { backgroundColor: '#052e16', borderColor: '#22c55e' },
    timeBlocked: { backgroundColor: '#450a0a', borderColor: '#ef4444' },

    timeText: { color: '#f8fafc', fontWeight: '800', fontSize: 13 },
    blockLabel: { marginTop: 4, fontSize: 10, color: '#fecaca', fontWeight: '600', textAlign: 'center' }
});
