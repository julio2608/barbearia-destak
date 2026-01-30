import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert } from 'react-native';
import { useEffect, useState } from 'react';
import { db } from '../../src/services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

export default function HorariosAdmin() {
    const [horarios, setHorarios] = useState<string[]>([]);
    const [novoHorario, setNovoHorario] = useState('');

    useEffect(() => {
        carregar();
    }, []);

    async function carregar() {
        const ref = doc(db, 'config', 'horarios');
        const snap = await getDoc(ref);

        if (snap.exists()) {
            const data = snap.data();
            setHorarios(data.horarios || []);
        }
    }

    async function salvar(novos: string[]) {
        await setDoc(doc(db, 'config', 'horarios'), {
            horarios: novos
        });
        setHorarios(novos);
    }

    function adicionar() {
        if (!novoHorario) return;

        if (horarios.includes(novoHorario)) {
            Alert.alert('Erro', 'Horário já existe');
            return;
        }

        const novos = [...horarios, novoHorario].sort();
        salvar(novos);
        setNovoHorario('');
    }

    function remover(h: string) {
        Alert.alert('Remover horário', `Remover ${h}?`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Remover',
                style: 'destructive',
                onPress: async () => {
                    const novos = horarios.filter(x => x !== h);
                    salvar(novos);
                }
            }
        ]);
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Configurar horários</Text>
            <Text style={styles.subtitle}>Controle total da agenda</Text>

            <View style={styles.addBox}>
                <TextInput
                    placeholder="Ex: 09:30"
                    placeholderTextColor="#94a3b8"
                    value={novoHorario}
                    onChangeText={setNovoHorario}
                    style={styles.input}
                />
                <TouchableOpacity style={styles.btnAdd} onPress={adicionar}>
                    <Ionicons name="add" size={22} color="#fff" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={horarios}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                    <View style={styles.item}>
                        <Text style={styles.time}>{item}</Text>
                        <TouchableOpacity onPress={() => remover(item)}>
                            <Ionicons name="trash-outline" size={20} color="#dc2626" />
                        </TouchableOpacity>
                    </View>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#020617' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 13, color: '#94a3b8', marginBottom: 20 },

    addBox: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    input: {
        flex: 1,
        backgroundColor: '#0f172a',
        borderRadius: 10,
        padding: 12,
        color: '#fff'
    },
    btnAdd: {
        backgroundColor: '#16a34a',
        borderRadius: 10,
        padding: 12,
        justifyContent: 'center',
        alignItems: 'center'
    },

    item: {
        backgroundColor: '#0f172a',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    time: { color: '#fff', fontSize: 15, fontWeight: 'bold' }
});
