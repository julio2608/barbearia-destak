import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, FlatList, Alert, RefreshControl } from 'react-native';
import { useEffect, useState } from 'react';
import { db } from '../../src/services/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

type Expense = {
    id: string;
    descricao: string;
    categoria: string;
    valor: number;
    data: string;
};

/* ====== PRÉ-DEFINIÇÕES ====== */

const DESCRICOES_PADRAO = [
    'Aluguel',
    'Energia/Água',
    'Internet',
    'Produto',
    'Fornecedor',
    'Outro'
];

const CATEGORIAS = [
    'Fixo',
    'Variável'
];

export default function LancamentoGastos() {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [descricao, setDescricao] = useState('');
    const [descricaoCustom, setDescricaoCustom] = useState('');
    const [categoria, setCategoria] = useState('Fixo');
    const [valor, setValor] = useState('');

    const [data, setData] = useState(new Date());
    const [showCalendar, setShowCalendar] = useState(false);

    const [gastos, setGastos] = useState<Expense[]>([]);

    useEffect(() => {
        carregarGastos();
    }, []);

    async function carregarGastos() {
        try {
            setLoading(true);
            const snap = await getDocs(collection(db, 'expenses'));

            const list: Expense[] = [];
            snap.forEach(d => {
                list.push({ id: d.id, ...(d.data() as any) });
            });

            list.sort((a, b) => b.data.localeCompare(a.data));
            setGastos(list);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }

    async function salvarGasto() {
        const descFinal = descricao === 'Outro' ? descricaoCustom : descricao;

        if (!descFinal || !valor) {
            Alert.alert('Erro', 'Informe descrição e valor');
            return;
        }

        const v = Number(valor.replace(',', '.'));

        if (isNaN(v) || v <= 0) {
            Alert.alert('Erro', 'Valor inválido');
            return;
        }

        await addDoc(collection(db, 'expenses'), {
            descricao: descFinal,
            categoria,
            valor: v,
            data: data.toISOString().split('T')[0],
            createdAt: serverTimestamp()
        });

        // reset
        setDescricao('');
        setDescricaoCustom('');
        setCategoria('Fixo');
        setValor('');
        setData(new Date());

        carregarGastos();
    }

    async function excluirGasto(id: string) {
        Alert.alert(
            'Excluir gasto',
            'Deseja excluir este gasto?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteDoc(doc(db, 'expenses', id));
                        carregarGastos();
                    }
                }
            ]
        );
    }

    const onRefresh = async () => {
        setRefreshing(true);
        await carregarGastos();
    };

    function formatMoney(v: number) {
        return `R$ ${v.toFixed(2).replace('.', ',')}`;
    }

    function formatDateBR(d: Date) {
        return d.toLocaleDateString('pt-BR');
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ef4444" />
            }
        >

            <Text style={styles.title}>Lançamento de gastos</Text>
            <Text style={styles.subtitle}>Saídas financeiras</Text>

            {/* FORM */}
            <View style={styles.formCard}>

                {/* DATA */}
                <TouchableOpacity style={styles.dateBtn} onPress={() => setShowCalendar(true)}>
                    <Ionicons name="calendar-outline" size={18} color="#fff" />
                    <Text style={styles.dateText}>{formatDateBR(data)}</Text>
                </TouchableOpacity>

                {showCalendar && (
                    <DateTimePicker
                        value={data}
                        mode="date"
                        display="calendar"
                        onChange={(_, selectedDate) => {
                            setShowCalendar(false);
                            if (selectedDate) setData(selectedDate);
                        }}
                    />
                )}

                {/* DESCRIÇÃO */}
                <Text style={styles.label}>Descrição</Text>
                <View style={styles.chipsRow}>
                    {DESCRICOES_PADRAO.map(item => (
                        <TouchableOpacity
                            key={item}
                            style={[styles.chip, descricao === item && styles.chipActive]}
                            onPress={() => setDescricao(item)}
                        >
                            <Text style={styles.chipText}>{item}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {descricao === 'Outro' && (
                    <TextInput
                        style={styles.input}
                        placeholder="Descrição personalizada"
                        placeholderTextColor="#94a3b8"
                        value={descricaoCustom}
                        onChangeText={setDescricaoCustom}
                    />
                )}

                {/* CATEGORIA */}
                <Text style={styles.label}>Categoria</Text>
                <View style={styles.chipsRow}>
                    {CATEGORIAS.map(cat => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.chip, categoria === cat && styles.chipActive]}
                            onPress={() => setCategoria(cat)}
                        >
                            <Text style={styles.chipText}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* VALOR */}
                <TextInput
                    style={[styles.input, styles.valorInput]}
                    placeholder="Valor"
                    placeholderTextColor="#fca5a5"
                    keyboardType="numeric"
                    value={valor}
                    onChangeText={setValor}
                />

                <TouchableOpacity style={styles.saveBtn} onPress={salvarGasto}>
                    <Ionicons name="remove-circle-outline" size={20} color="#fff" />
                    <Text style={styles.saveText}> Lançar gasto</Text>
                </TouchableOpacity>

            </View>

            {/* LISTA */}
            <Text style={styles.listTitle}>Histórico</Text>

            <FlatList
                data={gastos}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                    <View style={styles.item}>
                        <View>
                            <Text style={styles.itemTitle}>{item.descricao}</Text>
                            <Text style={styles.itemSub}>
                                {item.categoria} • {item.data}
                            </Text>
                        </View>

                        <View style={styles.right}>
                            <Text style={styles.value}>{formatMoney(item.valor)}</Text>
                            <TouchableOpacity onPress={() => excluirGasto(item.id)}>
                                <Ionicons name="trash-outline" size={18} color="#dc2626" />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />

        </ScrollView>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#020617', padding: 16 },

    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 13, color: '#94a3b8', marginBottom: 14 },

    formCard: {
        backgroundColor: '#0f172a',
        borderRadius: 16,
        padding: 14,
        marginBottom: 20
    },

    dateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#020617',
        padding: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#1e293b',
        marginBottom: 10
    },

    dateText: { color: '#fff', fontSize: 13 },

    label: { color: '#94a3b8', fontSize: 12, marginTop: 6, marginBottom: 4 },

    chipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 6
    },

    chip: {
        backgroundColor: '#020617',
        borderRadius: 20,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#1e293b'
    },

    chipActive: {
        backgroundColor: '#7f1d1d',
        borderColor: '#991b1b'
    },

    chipText: { color: '#fff', fontSize: 12 },

    input: {
        backgroundColor: '#020617',
        color: '#fff',
        borderRadius: 10,
        padding: 10,
        borderWidth: 1,
        borderColor: '#1e293b',
        marginBottom: 8,
        fontSize: 13
    },

    valorInput: {
        borderColor: '#7f1d1d',
        color: '#f87171'
    },

    saveBtn: {
        backgroundColor: '#dc2626',
        padding: 12,
        borderRadius: 12,
        marginTop: 6,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 6
    },

    saveText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

    listTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 },

    item: {
        backgroundColor: '#0f172a',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },

    itemTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
    itemSub: { color: '#94a3b8', fontSize: 11 },

    right: { alignItems: 'flex-end', gap: 4 },

    value: { color: '#ef4444', fontWeight: 'bold', fontSize: 13 }
});
