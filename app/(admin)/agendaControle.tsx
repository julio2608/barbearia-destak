import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, RefreshControl } from 'react-native';
import { useEffect, useState } from 'react';
import { db } from '../../src/services/firebase';
import { doc, setDoc, onSnapshot, getDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';

const DIAS_LABEL = [
    { id: 1, nome: 'Seg' },
    { id: 2, nome: 'Ter' },
    { id: 3, nome: 'Qua' },
    { id: 4, nome: 'Qui' },
    { id: 5, nome: 'Sex' },
    { id: 6, nome: 'Sáb' },
    { id: 0, nome: 'Dom' }
];

export default function AgendaControle() {

    /* ================= STATES ================= */

    const [aberta, setAberta] = useState(false);
    const [mensagem, setMensagem] = useState('Agenda fechada');

    const [inicio, setInicio] = useState<string | null>(null);
    const [fim, setFim] = useState<string | null>(null);

    const [mostrarCalendario, setMostrarCalendario] = useState(false);

    const [diasSemana, setDiasSemana] = useState<Record<number, boolean>>({
        0: false,
        1: true,
        2: true,
        3: true,
        4: true,
        5: true,
        6: false
    });

    const [alterado, setAlterado] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    /* ================= FIRESTORE SYNC ================= */

    function sincronizar(data?: any) {
        if (!data) return;

        setAberta(!!data.aberta);
        setMensagem(data.mensagem || 'Agenda fechada');

        if (data.periodo) {
            setInicio(data.periodo.inicio || null);
            setFim(data.periodo.fim || null);
        } else {
            setInicio(null);
            setFim(null);
        }

        if (data.diasSemana) {
            setDiasSemana(data.diasSemana);
        }

        setAlterado(false);
    }

    useEffect(() => {
        const ref = doc(db, 'config', 'agenda');

        const unsub = onSnapshot(ref, (snap) => {
            if (snap.exists()) {
                sincronizar(snap.data());
            } else {
                setDoc(ref, {
                    aberta: false,
                    mensagem: 'Agenda fechada',
                    periodo: null,
                    diasSemana: diasSemana
                });
            }

            setLoading(false);
        });

        return () => unsub();
    }, []);

    /* ================= REFRESH ================= */

    const onRefresh = async () => {
        try {
            setRefreshing(true);
            const ref = doc(db, 'config', 'agenda');
            const snap = await getDoc(ref);
            if (snap.exists()) {
                sincronizar(snap.data());
            }
        } finally {
            setRefreshing(false);
        }
    };

    /* ================= UTILS ================= */

    function diffDias(d1: string, d2: string) {
        const a = new Date(d1);
        const b = new Date(d2);
        const diff = Math.abs(b.getTime() - a.getTime());
        return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
    }

    /* ================= DATA ================= */

    function selecionarData(date: string) {

        setAlterado(true);

        if (!inicio) {
            setInicio(date);
            setFim(null);
            return;
        }

        if (inicio && !fim) {

            if (new Date(date) < new Date(inicio)) {
                setFim(inicio);
                setInicio(date);
            } else {
                setFim(date);
            }

            setTimeout(() => {
                setMostrarCalendario(false);
            }, 300);

            return;
        }

        if (inicio && fim) {
            setInicio(date);
            setFim(null);
        }
    }

    /* ================= MARKED ================= */

    const marked: any = {};

    if (inicio) marked[inicio] = { startingDay: true, color: '#22c55e', textColor: '#fff' };
    if (fim) marked[fim] = { endingDay: true, color: '#22c55e', textColor: '#fff' };

    if (inicio && fim) {
        let current = new Date(inicio);
        const end = new Date(fim);

        while (current <= end) {
            const iso = current.toISOString().split('T')[0];
            if (iso !== inicio && iso !== fim) {
                marked[iso] = { color: '#16a34a', textColor: '#fff' };
            }
            current.setDate(current.getDate() + 1);
        }
    }

    /* ================= DIAS SEMANA ================= */

    function toggleDia(id: number) {
        setDiasSemana(prev => {
            const novo = { ...prev, [id]: !prev[id] };
            return novo;
        });
        setAlterado(true);
    }

    /* ================= SALVAR ================= */

    async function salvar() {
        try {
            const ref = doc(db, 'config', 'agenda');

            await setDoc(ref, {
                aberta,
                mensagem,
                periodo: inicio && fim ? { inicio, fim } : null,
                diasSemana
            }, { merge: true });

            setAlterado(false);
            Alert.alert('Sucesso', 'Configurações salvas');
        } catch {
            Alert.alert('Erro', 'Erro ao salvar');
        }
    }

    /* ================= UI ================= */

    if (loading) {
        return (
            <View style={styles.loading}>
                <Text style={{ color: '#fff' }}>Carregando...</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor="#22c55e"
                    colors={['#22c55e']}
                />
            }
        >

            <Text style={styles.title}>Controle da Agenda</Text>
            <Text style={styles.subtitle}>Regras de funcionamento</Text>

            {/* STATUS */}
            <View style={styles.card}>
                <View style={styles.row}>
                    <Ionicons
                        name={aberta ? 'checkmark-circle' : 'close-circle'}
                        size={28}
                        color={aberta ? '#22c55e' : '#ef4444'}
                    />
                    <Text style={styles.statusText}>
                        {aberta ? 'Agenda ABERTA' : 'Agenda FECHADA'}
                    </Text>
                </View>

                <TouchableOpacity
                    style={[styles.toggleBtn, aberta ? styles.btnClose : styles.btnOpen]}
                    onPress={() => {

                        // se estiver fechada → abre direto
                        if (!aberta) {
                            setAberta(true);
                            setAlterado(true);
                            return;
                        }

                        // se estiver aberta → pede confirmação antes de fechar
                        Alert.alert(
                            "Fechar agenda",
                            "Deseja realmente fechar toda a agenda?",
                            [
                                {
                                    text: "Não",
                                    style: "cancel"
                                },
                                {
                                    text: "Sim",
                                    style: "destructive",
                                    onPress: () => {
                                        setAberta(false);
                                        setAlterado(true);
                                    }
                                }
                            ]
                        );
                    }}
                >
                    <Text style={styles.toggleText}>
                        {aberta ? 'Fechar agenda' : 'Abrir agenda'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* DIAS SEMANA */}
            <View style={styles.card}>
                <Text style={styles.label}>Dias de funcionamento</Text>

                <View style={styles.weekBox}>
                    {DIAS_LABEL.map(d => (
                        <TouchableOpacity
                            key={d.id}
                            style={[
                                styles.dayBtn,
                                diasSemana[d.id] && styles.dayBtnActive
                            ]}
                            onPress={() => toggleDia(d.id)}
                        >
                            <Text style={[
                                styles.dayText,
                                diasSemana[d.id] && styles.dayTextActive
                            ]}>
                                {d.nome}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* PERÍODO */}
            <View style={styles.card}>
                <Text style={styles.label}>Período de abertura</Text>

                <TouchableOpacity
                    style={styles.openCalendarBtn}
                    onPress={() => setMostrarCalendario(!mostrarCalendario)}
                >
                    <Ionicons name="calendar-outline" size={20} color="#22c55e" />
                    <Text style={styles.openCalendarText}>
                        {inicio && fim ? `${inicio} → ${fim}` : 'Selecionar período'}
                    </Text>
                </TouchableOpacity>

                {mostrarCalendario && (
                    <Calendar
                        onDayPress={(day) => selecionarData(day.dateString)}
                        markedDates={marked}
                        markingType="period"
                        minDate={new Date().toISOString().split('T')[0]}
                        theme={{
                            calendarBackground: '#020617',
                            dayTextColor: '#fff',
                            monthTextColor: '#fff',
                            arrowColor: '#22c55e',
                            todayTextColor: '#22c55e'
                        }}
                    />
                )}
            </View>

            {/* MENSAGEM */}
            <View style={styles.card}>
                <Text style={styles.label}>Mensagem quando agenda estiver fechada</Text>
                <TextInput
                    value={mensagem}
                    onChangeText={(t) => {
                        setMensagem(t);
                        setAlterado(true);
                    }}
                    style={styles.input}
                    placeholder="Mensagem para o cliente"
                    placeholderTextColor="#94a3b8"
                />
            </View>

            {/* SALVAR */}
            <TouchableOpacity
                style={[
                    styles.saveBtn,
                    !alterado && { opacity: 0.5 }
                ]}
                disabled={!alterado}
                onPress={salvar}
            >
                <Ionicons name="save-outline" size={20} color="#fff" />
                <Text style={styles.saveText}>
                    {alterado ? 'Salvar configurações' : 'Configurações sincronizadas'}
                </Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#020617', padding: 20 },

    title: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 20 },

    card: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 16,
        marginBottom: 14
    },

    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    statusText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

    toggleBtn: {
        marginTop: 12,
        padding: 14,
        borderRadius: 12,
        alignItems: 'center'
    },

    btnOpen: { backgroundColor: '#16a34a' },
    btnClose: { backgroundColor: '#dc2626' },

    toggleText: { color: '#fff', fontWeight: 'bold' },

    label: { color: '#cbd5e1', marginBottom: 8, fontWeight: '600' },

    input: {
        backgroundColor: '#020617',
        borderRadius: 10,
        padding: 12,
        color: '#fff',
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    weekBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6
    },

    dayBtn: {
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: '#020617',
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    dayBtnActive: {
        backgroundColor: '#16a34a',
        borderColor: '#22c55e'
    },

    dayText: {
        color: '#cbd5e1',
        fontWeight: 'bold',
        fontSize: 12
    },

    dayTextActive: {
        color: '#fff'
    },

    openCalendarBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#020617',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    openCalendarText: {
        color: '#fff',
        fontWeight: '600'
    },

    saveBtn: {
        backgroundColor: '#2563eb',
        padding: 14,
        borderRadius: 14,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
        marginTop: 20
    },

    saveText: { color: '#fff', fontWeight: 'bold' },

    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617'
    }
});
