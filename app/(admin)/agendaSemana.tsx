// ================= PARTE 1/2 =================
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal, RefreshControl, TextInput } from 'react-native';
import { useEffect, useState, useRef } from 'react';
import { db } from '../../src/services/firebase';
import { secondaryAuth } from '../../src/services/secondaryAuth';
import {
    collection,
    getDocs,
    deleteDoc,
    doc,
    getDoc,
    updateDoc,
    setDoc,
    onSnapshot
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { createAppointmentAtomic } from '../../src/services/appointmentsService';

/* ================= CONFIG ================= */

const DIAS_EXIBIDOS = 14;
const DEFAULT_PASSWORD = '123456';

/* ================= TIPOS ================= */

type AppointmentStatus = 'confirmado' | 'realizado' | 'faltou';

type Appointment = {
    id: string;
    serviceId?: string;
    serviceName: string;
    serviceValue?: number;
    date: string;
    time: string;
    clientName: string;
    clientPhone: string;
    clientId: string;
    status: AppointmentStatus;
    checkedAt?: any;
};

type SlotBlock = {
    id: string;
    date: string;
    time: string;
    reason: string;
};

type User = {
    uid: string;
    email: string;
    nome: string;
    telefone: string;
};

/* ================= COMPONENT ================= */

export default function AgendaSemana() {

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [blocks, setBlocks] = useState<SlotBlock[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [weekDays, setWeekDays] = useState<string[]>([]);
    const [horarios, setHorarios] = useState<string[]>([]);

    const [diasSemanaConfig, setDiasSemanaConfig] = useState<Record<number, boolean>>({});
    const [agendaAberta, setAgendaAberta] = useState<boolean>(true);

    // NOVO → período da agenda
    const [periodoInicio, setPeriodoInicio] = useState<string | null>(null);
    const [periodoFim, setPeriodoFim] = useState<string | null>(null);

    // realtime refs
    const unsubAppointments = useRef<any>(null);
    const unsubSlots = useRef<any>(null);

    // modal principal
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [modoNovoCliente, setModoNovoCliente] = useState(false);

    // novo cliente
    const [novoNome, setNovoNome] = useState('');
    const [novoEmail, setNovoEmail] = useState('');
    const [novoTelefone, setNovoTelefone] = useState('');

    // busca
    const [searchUser, setSearchUser] = useState('');

    // modal valor serviço
    const [valorModalVisible, setValorModalVisible] = useState(false);
    const [valorServico, setValorServico] = useState('');
    const [appValorAtual, setAppValorAtual] = useState<Appointment | null>(null);

    useEffect(() => {
        let unsubConfig: any;

        async function start() {
            gerarDias();
            unsubConfig = carregarConfigAgenda();
            await carregarHorarios();
            await carregarUsuarios();
            iniciarRealtimeAgenda();
        }

        start();

        return () => {
            if (unsubAppointments.current) unsubAppointments.current();
            if (unsubSlots.current) unsubSlots.current();
            if (unsubConfig) unsubConfig();
        };
    }, []);

    function gerarDias() {
        const days: string[] = [];
        const now = new Date();

        for (let i = 0; i < DIAS_EXIBIDOS; i++) {
            const d = new Date(now);
            d.setDate(now.getDate() + i);
            days.push(d.toISOString().split('T')[0]);
        }

        setWeekDays(days);
    }

    function carregarConfigAgenda() {
        const ref = doc(db, 'config', 'agenda');

        return onSnapshot(ref, (snap) => {
            if (!snap.exists()) return;

            const data = snap.data();

            setDiasSemanaConfig(data.diasSemana || {});
            setAgendaAberta(!!data.aberta);

            if (data.periodo) {
                setPeriodoInicio(data.periodo.inicio || null);
                setPeriodoFim(data.periodo.fim || null);
            } else {
                setPeriodoInicio(null);
                setPeriodoFim(null);
            }

            console.log("CONFIG SEMANAL REALTIME:", data);
        });
    }

    async function carregarHorarios() {
        const snap = await getDoc(doc(db, 'config', 'horarios'));

        if (snap.exists()) {
            const data = snap.data();
            setHorarios(data.horarios || []);
        }
    }

    async function carregarUsuarios() {
        const userSnap = await getDocs(collection(db, 'users'));
        const userList: User[] = [];

        userSnap.forEach(u => {
            userList.push(u.data() as any);
        });

        setUsers(userList);
    }

    // realtime agenda
    function iniciarRealtimeAgenda() {
        setLoading(true);

        unsubAppointments.current = onSnapshot(
            collection(db, 'appointments'),
            (snap) => {
                const list: Appointment[] = [];

                snap.forEach(d => {
                    list.push({
                        id: d.id,
                        ...(d.data() as any)
                    });
                });

                setAppointments(list);
                setLoading(false);
            }
        );

        unsubSlots.current = onSnapshot(
            collection(db, 'slots'),
            (snap) => {
                const blockList: SlotBlock[] = [];

                snap.forEach(s => {
                    const data = s.data() as any;

                    if (data.type === 'block') {
                        const [dDate, dTime] = s.id.split('_');

                        blockList.push({
                            id: s.id,
                            date: dDate,
                            time: dTime,
                            reason: data.reason || 'Bloqueado'
                        });
                    }
                });

                setBlocks(blockList);
            }
        );
    }

    function formatDateBR(dateISO: string) {
        const [y, m, d] = dateISO.split('-').map(Number);

        return new Date(y, m - 1, d).toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: '2-digit',
            month: 'long'
        });
    }

    function getAppointment(date: string, time: string) {
        return appointments.find(
            a => a.date === date && a.time === time
        );
    }

    function getBlock(date: string, time: string) {
        return blocks.find(
            b => b.date === date && b.time === time
        );
    }

    /* CORREÇÃO PRINCIPAL */
    function isDiaAberto(dateISO: string): boolean {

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

        // valida período selecionado no controle
        if (periodoInicio && periodoFim) {
            const inicio = new Date(periodoInicio + 'T00:00:00');
            const fim = new Date(periodoFim + 'T23:59:59');

            if (dataAtual < inicio || dataAtual > fim) {
                return false;
            }
        }

        return true;
    }

    function isHorarioPassado(dateISO: string, time: string): boolean {
        const now = new Date();

        const [y, m, d] = dateISO.split('-').map(Number);
        const [h, min] = time.split(':').map(Number);

        return new Date(y, m - 1, d, h, min) < now;
    }

    const usersFiltrados = users.filter(u => {
        const termo = searchUser.toLowerCase();
        return (
            (u.nome || '').toLowerCase().includes(termo) ||
            (u.email || '').toLowerCase().includes(termo)
        );
    });

    /* ================= AÇÕES ================= */

    function abrirAgendamento(date: string, time: string) {
        setSelectedDate(date);
        setSelectedTime(time);
        setModoNovoCliente(false);
        setModalVisible(true);
    }

    async function agendarParaCliente(user: User) {
        await createAppointmentAtomic({
            serviceId: 'ADMIN',
            serviceName: 'Agendamento administrativo',
            date: selectedDate,
            time: selectedTime,
            clientName: user.nome || user.email,
            clientPhone: user.telefone || '',
            clientId: user.uid,
            status: 'confirmado'
        });

        setModalVisible(false);
        // 🔥 não precisa carregarAgenda → realtime já atualiza
    }

    async function criarUsuarioEAgendar() {
        const cred = await createUserWithEmailAndPassword(
            secondaryAuth,
            novoEmail.trim(),
            DEFAULT_PASSWORD
        );

        const uid = cred.user.uid;

        const novoUser: User = {
            uid,
            email: novoEmail.trim(),
            nome: novoNome,
            telefone: novoTelefone
        };

        await setDoc(doc(db, 'users', uid), novoUser);
        await agendarParaCliente(novoUser);
        resetNovo();
    }

    function resetNovo() {
        setModoNovoCliente(false);
        setNovoNome('');
        setNovoEmail('');
        setNovoTelefone('');
        setSearchUser('');
    }

    // 🔄 pull to refresh manual
    const onRefresh = async () => {
        setRefreshing(true);
        await carregarConfigAgenda();
        await carregarHorarios();
        await carregarUsuarios();
        setRefreshing(false);
    };
    // ================= PARTE 2/2 =================

    if (loading) {
        return <View style={styles.loadingBox}><Text style={styles.loadingText}>Carregando agenda...</Text></View>;
    }

    return (
        <View style={styles.root}>

            {/* HEADER FIXO */}
            <View style={styles.topHeader}>
                <Text style={styles.headerTitle}>Agenda semanal</Text>
                <Text style={styles.headerSubtitle}>Hoje + próximos {DIAS_EXIBIDOS} dias</Text>
            </View>

            {/* CONTEÚDO */}
            <ScrollView
                style={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {weekDays.map(date => {
                    const diaAberto = isDiaAberto(date);

                    return (
                        <View key={date} style={styles.dayBox}>
                            <Text style={[styles.dayTitle, !diaAberto && { color: '#f87171' }]}>
                                {formatDateBR(date)} {!diaAberto && '• FECHADO'}
                            </Text>

                            {horarios.map(time => {
                                const app = getAppointment(date, time);
                                const block = getBlock(date, time);
                                const passado = isHorarioPassado(date, time);

                                let status:
                                    | 'fechado'
                                    | 'bloqueado'
                                    | 'ocupado'
                                    | 'livre'
                                    | 'editavel'
                                    | 'pendente'
                                    | 'realizado'
                                    | 'faltou' = 'fechado';

                                if (!diaAberto) status = 'fechado';
                                else if (block) status = 'bloqueado';
                                else if (app?.status === 'realizado') status = 'realizado';
                                else if (app?.status === 'faltou') status = 'faltou';
                                else if (passado && app) status = 'pendente';
                                else if (passado && !app) status = 'editavel';
                                else if (app) status = 'ocupado';
                                else status = 'livre';

                                return (
                                    <View
                                        key={`${date}_${time}`}
                                        style={[
                                            styles.slot,
                                            status === 'fechado' && styles.slotFechado,
                                            status === 'bloqueado' && styles.slotBloqueado,
                                            status === 'ocupado' && styles.slotOcupado,
                                            status === 'livre' && styles.slotLivre,
                                            status === 'editavel' && styles.slotEditavel,
                                            status === 'pendente' && styles.slotPendente,
                                            status === 'realizado' && styles.slotRealizado,
                                            status === 'faltou' && styles.slotFaltou
                                        ]}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <View style={styles.rowLine}>
                                                <Text style={styles.timeInline}>{time}</Text>

                                                {app && (
                                                    <Text style={styles.clientInline}>{app.clientName}</Text>
                                                )}

                                                {status === 'livre' && <Text style={styles.livreInline}>Livre</Text>}
                                                {status === 'editavel' && <Text style={styles.editInline}>Editar horário</Text>}
                                                {status === 'pendente' && <Text style={styles.pendenteInline}>Pendente</Text>}
                                                {status === 'realizado' && <Text style={styles.realizadoInline}>Realizado</Text>}
                                                {status === 'faltou' && <Text style={styles.faltouInline}>Faltou</Text>}
                                                {status === 'bloqueado' && <Text style={styles.blockInline}>{block?.reason}</Text>}
                                                {status === 'fechado' && <Text style={styles.fecharInline}>Fechado</Text>}
                                            </View>

                                            {app && (
                                                <Text style={styles.byLine}>
                                                    Serviço: {app.serviceName || 'Não informado'}
                                                    {app.serviceValue !== undefined && ` • R$ ${app.serviceValue.toFixed(2)}`}
                                                </Text>
                                            )}
                                        </View>

                                        {/* AÇÕES */}

                                        {/* futuro livre */}
                                        {status === 'livre' && (
                                            <TouchableOpacity onPress={() => abrirAgendamento(date, time)}>
                                                <Ionicons name="add-circle-outline" size={22} color="#22c55e" />
                                            </TouchableOpacity>
                                        )}

                                        {/* passado sem cliente */}
                                        {status === 'editavel' && (
                                            <TouchableOpacity onPress={() => abrirAgendamento(date, time)}>
                                                <Ionicons name="create-outline" size={22} color="#38bdf8" />
                                            </TouchableOpacity>
                                        )}

                                        {/* passado com cliente */}
                                        {status === 'pendente' && app && (
                                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                                <TouchableOpacity onPress={() => confirmarServico(app)}>
                                                    <Ionicons name="checkmark-circle-outline" size={22} color="#22c55e" />
                                                </TouchableOpacity>

                                                <TouchableOpacity onPress={() => marcarFalta(app)}>
                                                    <Ionicons name="close-circle-outline" size={22} color="#dc2626" />
                                                </TouchableOpacity>
                                            </View>
                                        )}

                                        {/* ocupado futuro */}
                                        {status === 'ocupado' && app && (
                                            <TouchableOpacity onPress={() => cancelar(app)}>
                                                <Ionicons name="trash-outline" size={20} color="#dc2626" />
                                            </TouchableOpacity>
                                        )}

                                        {/* bloqueado */}
                                        {status === 'bloqueado' && block && (
                                            <TouchableOpacity onPress={() => desbloquearBloqueio(block)}>
                                                <Ionicons name="lock-open-outline" size={20} color="#22c55e" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    );
                })}
            </ScrollView>

            {/* MODAL PRINCIPAL */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>

                        {!modoNovoCliente ? (
                            <>
                                <Text style={styles.modalTitle}>Selecionar cliente</Text>
                                <Text style={styles.modalSub}>{selectedDate} às {selectedTime}</Text>

                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Pesquisar cliente..."
                                    placeholderTextColor="#64748b"
                                    value={searchUser}
                                    onChangeText={setSearchUser}
                                />

                                <ScrollView style={{ maxHeight: 260 }}>
                                    {usersFiltrados.map(user => (
                                        <TouchableOpacity
                                            key={user.uid}
                                            onPress={() => agendarParaCliente(user)}
                                            style={styles.userItem}
                                        >
                                            <Text style={styles.userName}>{user.nome || user.email}</Text>
                                            <Text style={styles.userPhone}>{user.telefone || ''}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                <TouchableOpacity onPress={() => setModoNovoCliente(true)} style={styles.newUserBtn}>
                                    <Ionicons name="person-add-outline" size={18} color="#22c55e" />
                                    <Text style={styles.newUserText}> Novo cliente</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.modalTitle}>Novo cliente</Text>

                                <TextInput style={styles.input} placeholder="Nome" placeholderTextColor="#94a3b8" value={novoNome} onChangeText={setNovoNome} />
                                <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#94a3b8" value={novoEmail} onChangeText={setNovoEmail} />
                                <TextInput style={styles.input} placeholder="Telefone" placeholderTextColor="#94a3b8" value={novoTelefone} onChangeText={setNovoTelefone} />

                                <Text style={{ color: '#94a3b8', fontSize: 11, marginBottom: 8 }}>
                                    Senha padrão: 123456
                                </Text>

                                <TouchableOpacity onPress={criarUsuarioEAgendar} style={styles.createBtn}>
                                    <Text style={styles.createText}>Criar cliente e agendar</Text>
                                </TouchableOpacity>

                                <TouchableOpacity onPress={() => setModoNovoCliente(false)} style={styles.backBtn}>
                                    <Text style={styles.cancelText}>Voltar</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                            <Text style={styles.cancelText}>Cancelar</Text>
                        </TouchableOpacity>

                    </View>
                </View>
            </Modal>

            {/* MODAL VALOR SERVIÇO */}
            <Modal visible={valorModalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>

                        <Text style={styles.modalTitle}>Valor do serviço</Text>
                        <Text style={styles.modalSub}>Informe o valor do serviço realizado</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Ex: 30.00"
                            placeholderTextColor="#94a3b8"
                            keyboardType="numeric"
                            value={valorServico}
                            onChangeText={setValorServico}
                        />

                        <TouchableOpacity
                            style={styles.createBtn}
                            onPress={async () => {
                                const valor = Number(valorServico.replace(',', '.'));

                                if (!valor || isNaN(valor)) {
                                    Alert.alert('Erro', 'Valor inválido');
                                    return;
                                }

                                if (!appValorAtual) return;

                                await updateDoc(doc(db, 'appointments', appValorAtual.id), {
                                    status: 'realizado',
                                    serviceValue: valor,
                                    checkedAt: new Date()
                                });

                                setValorModalVisible(false);
                                setAppValorAtual(null);
                                // realtime já atualiza sozinho
                            }}
                        >
                            <Text style={styles.createText}>Confirmar serviço</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => {
                                setValorModalVisible(false);
                                setAppValorAtual(null);
                            }}
                            style={styles.cancelBtn}
                        >
                            <Text style={styles.cancelText}>Cancelar</Text>
                        </TouchableOpacity>

                    </View>
                </View>
            </Modal>

        </View>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#020617' },

    topHeader: {
        paddingTop: 50,
        paddingBottom: 12,
        paddingHorizontal: 20,
        backgroundColor: '#020617',
        borderBottomWidth: 1,
        borderBottomColor: '#1e293b'
    },

    headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
    headerSubtitle: { fontSize: 14, color: '#94a3b8' },

    scroll: { flex: 1, padding: 20 },

    dayBox: { marginBottom: 26 },
    dayTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10, textTransform: 'capitalize' },

    slot: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10, marginBottom: 6 },

    slotLivre: { backgroundColor: '#052e16' },
    slotOcupado: { backgroundColor: '#1e293b' },
    slotBloqueado: { backgroundColor: '#3f1d1d' },
    slotFechado: { backgroundColor: '#020617', borderWidth: 1, borderColor: '#7f1d1d' },
    slotEditavel: { backgroundColor: '#082f49' },
    slotPendente: { backgroundColor: '#312e81' },
    slotRealizado: { backgroundColor: '#064e3b' },
    slotFaltou: { backgroundColor: '#3f1d1d' },

    rowLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },

    timeInline: { color: '#fff', fontWeight: 'bold', fontSize: 14, width: 52 },
    clientInline: { color: '#e5e7eb', fontSize: 14, flexShrink: 1 },

    livreInline: { color: '#86efac', fontSize: 13 },
    editInline: { color: '#7dd3fc', fontSize: 13 },
    pendenteInline: { color: '#c7d2fe', fontSize: 13 },
    realizadoInline: { color: '#6ee7b7', fontSize: 13, fontWeight: '600' },
    faltouInline: { color: '#fca5a5', fontSize: 13, fontWeight: '600' },

    blockInline: { color: '#fca5a5', fontSize: 13, fontWeight: '600' },
    fecharInline: { color: '#f87171', fontSize: 13, fontWeight: '600' },

    byLine: { color: '#60a5fa', fontSize: 11, marginLeft: 52, marginTop: 2 },

    loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#020617' },
    loadingText: { color: '#94a3b8' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    modalBox: { backgroundColor: '#020617', padding: 20, borderRadius: 12, width: '90%' },

    modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    modalSub: { color: '#94a3b8', marginBottom: 10 },

    userItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
    userName: { color: '#fff', fontWeight: '600' },
    userPhone: { color: '#94a3b8', fontSize: 12 },

    newUserBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
    newUserText: { color: '#22c55e', fontWeight: '600' },

    searchInput: {
        backgroundColor: '#0f172a',
        color: '#fff',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    input: { backgroundColor: '#0f172a', color: '#fff', borderRadius: 8, padding: 10, marginBottom: 8 },

    createBtn: { backgroundColor: '#22c55e', padding: 12, borderRadius: 8, marginTop: 10, alignItems: 'center' },
    createText: { color: '#020617', fontWeight: 'bold' },

    backBtn: { marginTop: 10, alignSelf: 'flex-end' },

    cancelBtn: { marginTop: 15, alignSelf: 'flex-end' },
    cancelText: { color: '#f87171' }
});
