import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { getServices } from '../../src/services/servicesService';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';

type Service = {
    id: string;
    nome: string;
    duracao: number | string;
    preco: number | string;
};

export default function Home() {
    const [services, setServices] = useState<Service[]>([]);

    useEffect(() => {
        async function load() {
            const data = await getServices();
            setServices(data);
        }
        load();
    }, []);

    function formatarPreco(valor: number | string | undefined | null) {
        if (valor === undefined || valor === null) return 'R$ --';

        const num = Number(valor);

        if (isNaN(num)) return 'R$ --';

        return `R$ ${num.toFixed(2).replace('.', ',')}`;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Barbearia Destak</Text>
            <Text style={styles.subtitle}>Escolha um serviço</Text>

            <FlatList
                data={services}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 30 }}
                renderItem={({ item }) => (
                    <View style={styles.card}>

                        {/* Ícone */}
                        <View style={styles.iconBox}>
                            <MaterialIcons name="content-cut" size={28} color="#16a34a" />
                        </View>

                        {/* Info */}
                        <View style={styles.info}>
                            <Text style={styles.nome}>{item.nome}</Text>

                            <View style={styles.row}>
                                <Ionicons name="time-outline" size={14} color="#9ca3af" />
                                <Text style={styles.duracao}>
                                    {Number(item.duracao)} min
                                </Text>
                            </View>
                        </View>

                        {/* Preço */}
                        <View style={styles.precoBox}>
                            <Text style={styles.preco}>
                                {formatarPreco(item.preco)}
                            </Text>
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
        fontSize: 26,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4
    },
    subtitle: {
        fontSize: 14,
        color: '#94a3b8',
        marginBottom: 20
    },
    card: {
        backgroundColor: '#0f172a',
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 4
    },
    iconBox: {
        width: 50,
        height: 50,
        borderRadius: 12,
        backgroundColor: '#020617',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12
    },
    info: {
        flex: 1
    },
    nome: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 6
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6
    },
    duracao: {
        fontSize: 13,
        color: '#9ca3af'
    },
    precoBox: {
        backgroundColor: '#16a34a20',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 10
    },
    preco: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#16a34a'
    }
});
