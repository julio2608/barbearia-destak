import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Alert, RefreshControl } from 'react-native';
import { useEffect, useState } from 'react';
import { db } from '../../src/services/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

type Cliente = {
    id: string;
    nome: string;
    telefone: string;
    email: string;
    role: 'admin' | 'user';
    status: 'ativo' | 'inativo';
    totalAgendamentos: number;
    ultimaVisita?: string;
};

export default function Clientes() {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [modalVisible, setModalVisible] = useState(false);
    const [acaoModalVisible, setAcaoModalVisible] = useState(false);
    const [clienteAtual, setClienteAtual] = useState<Cliente | null>(null);

    const [nome, setNome] = useState('');
    const [telefone, setTelefone] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<'admin' | 'user'>('user');
    const [status, setStatus] = useState<'ativo' | 'inativo'>('ativo');

    useEffect(() => {
        carregarClientes();
    }, []);

    async function carregarClientes() {
        try {
            setLoading(true);

            const usersSnap = await getDocs(collection(db, 'users'));
            const appsSnap = await getDocs(collection(db, 'appointments'));

            const appointments = appsSnap.docs.map(d => ({
                id: d.id,
                ...d.data()
            })) as any[];

            const list: Cliente[] = [];

            for (const u of usersSnap.docs) {
                const data = u.data() as any;

                const userAppointments = appointments.filter(a => a.clientId === u.id);

                userAppointments.sort((a, b) => {
                    const da = new Date(`${a.date}T${a.time}`);
                    const dbb = new Date(`${b.date}T${b.time}`);
                    return dbb.getTime() - da.getTime();
                });

                list.push({
                    id: u.id,
                    nome: data.nome || 'Sem nome',
                    telefone: data.telefone || '',
                    email: data.email || '',
                    role: data.role === 'admin' ? 'admin' : 'user',
                    status: data.status === 'inativo' ? 'inativo' : 'ativo',
                    totalAgendamentos: userAppointments.length,
                    ultimaVisita: userAppointments[0]
                        ? `${userAppointments[0].date} ${userAppointments[0].time}`
                        : undefined
                });
            }

            list.sort((a, b) => b.totalAgendamentos - a.totalAgendamentos);
            setClientes(list);

        } finally {
            setLoading(false);
        }
    }

    async function onRefresh() {
        setRefreshing(true);
        await carregarClientes();
        setRefreshing(false);
    }

    function formatarDataBR(dateTime?: string) {
        if (!dateTime) return 'Nunca veio';
        const [date, time] = dateTime.split(' ');
        const [y, m, d] = date.split('-').map(Number);
        const dt = new Date(y, m - 1, d);
        return `${dt.toLocaleDateString('pt-BR')} • ${time}`;
    }

    function abrirEdicao(cliente: Cliente) {
        setClienteAtual(cliente);
        setNome(cliente.nome);
        setTelefone(cliente.telefone);
        setEmail(cliente.email);
        setRole(cliente.role);
        setStatus(cliente.status);
        setModalVisible(true);
    }

    async function salvarEdicao() {
        if (!clienteAtual) return;

        await updateDoc(doc(db, 'users', clienteAtual.id), {
            nome,
            telefone,
            email,
            role,
            status
        });

        setModalVisible(false);
        setClienteAtual(null);
        carregarClientes();
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Clientes</Text>
            <Text style={styles.subtitle}>Gestão de clientes</Text>

            <FlatList
                data={clientes}
                keyExtractor={item => item.id}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#22c55e"
                    />
                }
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.card} onPress={() => abrirEdicao(item)}>
                        <View style={styles.left}>
                            <Text style={styles.nome}>
                                {item.nome}{' '}
                                {item.role === 'admin' ? '👑' : '👤'}
                                {item.status === 'inativo' && ' 🚫'}
                            </Text>
                            <Text style={styles.sub}>
                                {item.telefone || 'Sem telefone'} • {item.email || 'Sem email'}
                            </Text>
                            <Text style={styles.ultima}>
                                Última visita: {formatarDataBR(item.ultimaVisita)}
                            </Text>
                        </View>

                        <View style={styles.badge}>
                            <Text style={styles.badgeNumber}>{item.totalAgendamentos}</Text>
                            <Text style={styles.badgeText}>visitas</Text>
                        </View>
                    </TouchableOpacity>
                )}
            />

            {/* MODAL PRINCIPAL */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>

                        <Text style={styles.modalTitle}>Gerenciar cliente</Text>

                        <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Nome" placeholderTextColor="#94a3b8" />
                        <TextInput style={styles.input} value={telefone} onChangeText={setTelefone} placeholder="Telefone" placeholderTextColor="#94a3b8" />
                        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor="#94a3b8" />

                        <Text style={styles.label}>Perfil</Text>
                        <View style={styles.row}>
                            <TouchableOpacity style={[styles.opt, role === 'user' && styles.active]} onPress={() => setRole('user')}>
                                <Text style={styles.optText}>Usuário</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.opt, role === 'admin' && styles.active]} onPress={() => setRole('admin')}>
                                <Text style={styles.optText}>Admin</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={() => setAcaoModalVisible(true)}
                        >
                            <Text style={styles.actionText}>Excluir/Desativar</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.saveBtn} onPress={salvarEdicao}>
                            <Text style={styles.saveText}>Salvar alterações</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                            <Text style={styles.cancelText}>Cancelar</Text>
                        </TouchableOpacity>

                    </View>
                </View>
            </Modal>
            {/* MODAL AÇÃO */}
            <Modal visible={acaoModalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.actionModalBox}>

                        <Text style={styles.modalTitle}>O que deseja fazer?</Text>

                        <TouchableOpacity
                            style={styles.desativarBtn}
                            onPress={async () => {
                                if (!clienteAtual) return;
                                await updateDoc(doc(db, 'users', clienteAtual.id), {
                                    status: 'inativo'
                                });
                                setStatus('inativo');
                                setAcaoModalVisible(false);
                                carregarClientes();
                            }}
                        >
                            <Text style={styles.desativarText}>Desativar cliente</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.excluirBtn}
                            onPress={() => {
                                Alert.alert(
                                    'Excluir permanentemente',
                                    'Essa ação é irreversível. Deseja continuar?',
                                    [
                                        { text: 'Cancelar', style: 'cancel' },
                                        {
                                            text: 'Excluir',
                                            style: 'destructive',
                                            onPress: async () => {
                                                if (!clienteAtual) return;
                                                await deleteDoc(doc(db, 'users', clienteAtual.id));
                                                setAcaoModalVisible(false);
                                                setModalVisible(false);
                                                carregarClientes();
                                            }
                                        }
                                    ]
                                );
                            }}
                        >
                            <Text style={styles.excluirText}>Excluir permanentemente</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={() => setAcaoModalVisible(false)}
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
    container: { flex: 1, padding: 20, backgroundColor: '#020617' },
    title: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 16 },

    card: {
        backgroundColor: '#0f172a',
        borderRadius: 14,
        padding: 12,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },

    left: { flex: 1 },
    nome: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
    sub: { fontSize: 12, color: '#94a3b8' },
    ultima: { fontSize: 11, color: '#64748b', marginTop: 2 },

    badge: {
        backgroundColor: '#020617',
        borderRadius: 10,
        paddingVertical: 4,
        paddingHorizontal: 8,
        alignItems: 'center'
    },
    badgeNumber: { color: '#22c55e', fontSize: 13, fontWeight: 'bold' },
    badgeText: { fontSize: 9, color: '#94a3b8' },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center'
    },

    modalBox: {
        backgroundColor: '#020617',
        padding: 18,
        borderRadius: 16,
        width: '92%'
    },

    actionModalBox: {
        backgroundColor: '#020617',
        padding: 20,
        borderRadius: 16,
        width: '85%'
    },

    modalTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10
    },

    input: {
        backgroundColor: '#0f172a',
        color: '#fff',
        borderRadius: 10,
        padding: 10,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    label: { color: '#94a3b8', fontSize: 12, marginTop: 6, marginBottom: 4 },

    row: { flexDirection: 'row', gap: 8, marginBottom: 8 },

    opt: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: '#0f172a',
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    active: { backgroundColor: '#064e3b', borderColor: '#065f46' },

    optText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },

    actionBtn: {
        backgroundColor: '#1e293b',
        padding: 10,
        borderRadius: 10,
        marginTop: 8,
        alignItems: 'center'
    },

    actionText: {
        color: '#facc15',
        fontWeight: 'bold',
        fontSize: 12
    },

    desativarBtn: {
        backgroundColor: '#1e293b',
        padding: 12,
        borderRadius: 10,
        marginTop: 10,
        alignItems: 'center'
    },

    desativarText: {
        color: '#facc15',
        fontWeight: 'bold'
    },

    excluirBtn: {
        backgroundColor: '#7f1d1d',
        padding: 12,
        borderRadius: 10,
        marginTop: 10,
        alignItems: 'center'
    },

    excluirText: {
        color: '#fff',
        fontWeight: 'bold'
    },

    saveBtn: {
        backgroundColor: '#22c55e',
        padding: 12,
        borderRadius: 10,
        marginTop: 10,
        alignItems: 'center'
    },

    saveText: { color: '#020617', fontWeight: 'bold' },

    cancelBtn: { marginTop: 10, alignItems: 'center' },
    cancelText: { color: '#f87171' }
});
