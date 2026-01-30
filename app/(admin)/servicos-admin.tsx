import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, TextInput, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import { auth, db } from '../../src/services/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type Service = {
    id: string;
    nome: string;
    duracao: number;
    preco: number;
};

export default function ServicosAdmin() {
    const router = useRouter();

    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [editando, setEditando] = useState<Service | null>(null);

    const [nome, setNome] = useState('');
    const [duracao, setDuracao] = useState('');
    const [preco, setPreco] = useState('');

    useEffect(() => {
        validarAdmin();
    }, []);

    async function validarAdmin() {
        try {
            const user = auth.currentUser;
            if (!user) {
                router.replace('/login');
                return;
            }

            const snap = await getDoc(doc(db, 'users', user.uid));

            if (!snap.exists() || snap.data()?.role !== 'admin') {
                Alert.alert('Acesso negado', 'Área restrita para administradores');
                router.replace('/(tabs)');
                return;
            }

            carregarServicos();
        } catch (e) {
            console.log('Erro validação admin:', e);
            router.replace('/(tabs)');
        }
    }

    async function carregarServicos() {
        try {
            setLoading(true);
            const snap = await getDocs(collection(db, 'services'));
            const list: Service[] = [];

            snap.forEach(d => {
                const data = d.data() as any;
                list.push({
                    id: d.id,
                    nome: data.nome,
                    duracao: Number(data.duracao),
                    preco: Number(data.preco)
                });
            });

            list.sort((a, b) => a.nome.localeCompare(b.nome));
            setServices(list);

        } catch (e) {
            console.log('Erro ao carregar serviços:', e);
        } finally {
            setLoading(false);
        }
    }

    function abrirNovo() {
        setEditando(null);
        setNome('');
        setDuracao('');
        setPreco('');
        setModalVisible(true);
    }

    function abrirEdicao(service: Service) {
        setEditando(service);
        setNome(service.nome);
        setDuracao(String(service.duracao));
        setPreco(String(service.preco));
        setModalVisible(true);
    }

    async function salvar() {
        if (!nome || !duracao || !preco) {
            Alert.alert('Erro', 'Preencha todos os campos');
            return;
        }

        const dur = Number(duracao);
        const pr = Number(preco);

        if (isNaN(dur) || isNaN(pr)) {
            Alert.alert('Erro', 'Duração e preço devem ser numéricos');
            return;
        }

        try {
            if (editando) {
                // ✏️ update
                await updateDoc(doc(db, 'services', editando.id), {
                    nome,
                    duracao: dur,
                    preco: pr,
                    updatedAt: new Date()
                });
            } else {
                // ➕ create
                await addDoc(collection(db, 'services'), {
                    nome,
                    duracao: dur,
                    preco: pr,
                    active: true,
                    createdAt: new Date()
                });
            }

            setModalVisible(false);
            carregarServicos();

        } catch (e) {
            console.log('Erro ao salvar serviço:', e);
            Alert.alert('Erro', 'Erro ao salvar serviço');
        }
    }

    async function excluir(service: Service) {
        Alert.alert(
            'Excluir serviço',
            `Deseja excluir "${service.nome}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteDoc(doc(db, 'services', service.id));
                            carregarServicos();
                        } catch {
                            Alert.alert('Erro', 'Erro ao excluir serviço');
                        }
                    }
                }
            ]
        );
    }

    function formatarPreco(valor: number) {
        return `R$ ${valor.toFixed(2).replace('.', ',')}`;
    }

    if (loading) {
        return (
            <View style={styles.loading}>
                <Text style={styles.loadingText}>Carregando serviços...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* HEADER */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Serviços</Text>
                    <Text style={styles.subtitle}>Painel administrativo</Text>
                </View>

                <TouchableOpacity onPress={abrirNovo} style={styles.addBtn}>
                    <Ionicons name="add" size={26} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* LISTA */}
            <FlatList
                data={services}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingBottom: 30 }}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <View style={styles.left}>
                            <Text style={styles.nome}>{item.nome}</Text>
                            <Text style={styles.info}>⏱ {item.duracao} min</Text>
                            <Text style={styles.info}>💰 {formatarPreco(item.preco)}</Text>
                        </View>

                        <View style={styles.actions}>
                            <TouchableOpacity onPress={() => abrirEdicao(item)}>
                                <Ionicons name="create-outline" size={22} color="#60a5fa" />
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => excluir(item)}>
                                <Ionicons name="trash-outline" size={22} color="#dc2626" />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            {/* MODAL */}
            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            {editando ? 'Editar serviço' : 'Novo serviço'}
                        </Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Nome do serviço"
                            value={nome}
                            onChangeText={setNome}
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Duração (min)"
                            value={duracao}
                            onChangeText={setDuracao}
                            keyboardType="numeric"
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Preço"
                            value={preco}
                            onChangeText={setPreco}
                            keyboardType="numeric"
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.btn, styles.cancelar]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={styles.btnText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.btn, styles.salvar]}
                                onPress={salvar}
                            >
                                <Text style={styles.btnText}>Salvar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#020617'
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff'
    },
    subtitle: {
        fontSize: 13,
        color: '#94a3b8'
    },
    addBtn: {
        backgroundColor: '#16a34a',
        padding: 10,
        borderRadius: 12
    },
    card: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    left: {
        flex: 1
    },
    nome: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff'
    },
    info: {
        fontSize: 13,
        color: '#94a3b8',
        marginTop: 4
    },
    actions: {
        flexDirection: 'row',
        gap: 14
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
    },
    modalCard: {
        backgroundColor: '#0f172a',
        width: '100%',
        borderRadius: 20,
        padding: 20
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 14
    },
    input: {
        backgroundColor: '#020617',
        borderRadius: 10,
        padding: 12,
        color: '#fff',
        marginBottom: 10
    },
    modalActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 10
    },
    btn: {
        flex: 1,
        padding: 14,
        borderRadius: 12,
        alignItems: 'center'
    },
    salvar: {
        backgroundColor: '#16a34a'
    },
    cancelar: {
        backgroundColor: '#334155'
    },
    btnText: {
        color: '#fff',
        fontWeight: 'bold'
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
