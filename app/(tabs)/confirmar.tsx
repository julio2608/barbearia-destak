import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { createAppointmentAtomic } from '../../src/services/appointmentsService';
import { scheduleAppointmentNotifications } from '../../src/services/notificationService';
import { useEffect } from 'react';
import { auth } from '../../src/services/firebase';
import { Ionicons } from '@expo/vector-icons';

export default function Confirmar() {
    const params = useLocalSearchParams();
    const router = useRouter();

    const serviceId = params.serviceId as string | undefined;
    const serviceName = params.serviceName as string | undefined;
    const preco = params.preco as string | undefined;
    const date = params.date as string | undefined;
    const time = params.time as string | undefined;
    const clientName = params.clientName as string | undefined;
    const clientPhone = params.clientPhone as string | undefined;

    useEffect(() => {
        if (
            !serviceId ||
            !serviceName ||
            !date ||
            !time ||
            !clientName ||
            !clientPhone
        ) {
            Alert.alert(
                "Fluxo inválido",
                "Dados do agendamento incompletos. Retornando ao início."
            );
            router.replace('/(tabs)');
        }
    }, []);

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

    function formatarPreco(valor?: string) {
        if (!valor) return null;
        const num = Number(valor);
        if (isNaN(num)) return null;
        return `R$ ${num.toFixed(2).replace('.', ',')}`;
    }

    async function confirmarAgendamento() {
        try {
            const user = auth.currentUser;

            if (!user) {
                Alert.alert("Erro", "Usuário não autenticado");
                return;
            }

            if (
                !serviceId ||
                !serviceName ||
                !date ||
                !time ||
                !clientName ||
                !clientPhone
            ) {
                Alert.alert("Erro", "Dados incompletos para confirmação.");
                return;
            }

            // 🔐 criação atômica (anti-concorrência)
            await createAppointmentAtomic({
                serviceId,
                serviceName,
                date,
                time,
                clientName,
                clientPhone,
                clientId: user.uid,
                status: "confirmado"
            });

            // 🔔 agendar notificações
            await scheduleAppointmentNotifications(
                date,
                time,
                serviceName
            );

            Alert.alert("Sucesso", "Agendamento confirmado!");
            router.replace('/(tabs)/marcacoes');

        } catch (e: any) {

            if (e.message === 'HORARIO_OCUPADO') {
                Alert.alert(
                    'Horário indisponível',
                    'Este horário acabou de ser reservado por outro cliente. Escolha outro.'
                );
                router.replace('/(tabs)/agendar');
                return;
            }

            console.error('Erro ao confirmar:', e);
            Alert.alert("Erro", "Erro ao confirmar agendamento");
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Confirmar agendamento</Text>
            <Text style={styles.subtitle}>Revise os dados antes de confirmar</Text>

            <View style={styles.card}>

                <View style={styles.row}>
                    <Ionicons name="cut-outline" size={18} color="#16a34a" />
                    <View>
                        <Text style={styles.label}>Serviço</Text>
                        <Text style={styles.value}>{serviceName}</Text>
                    </View>
                </View>

                {preco && (
                    <View style={styles.row}>
                        <Ionicons name="cash-outline" size={18} color="#16a34a" />
                        <View>
                            <Text style={styles.label}>Valor</Text>
                            <Text style={styles.value}>{formatarPreco(preco)}</Text>
                        </View>
                    </View>
                )}

                <View style={styles.row}>
                    <Ionicons name="calendar-outline" size={18} color="#16a34a" />
                    <View>
                        <Text style={styles.label}>Data</Text>
                        <Text style={styles.value}>
                            {date ? formatarDataBR(date) : '-'}
                        </Text>
                    </View>
                </View>

                <View style={styles.row}>
                    <Ionicons name="time-outline" size={18} color="#16a34a" />
                    <View>
                        <Text style={styles.label}>Horário</Text>
                        <Text style={styles.value}>{time}</Text>
                    </View>
                </View>

                <View style={styles.row}>
                    <Ionicons name="person-outline" size={18} color="#16a34a" />
                    <View>
                        <Text style={styles.label}>Cliente</Text>
                        <Text style={styles.value}>{clientName}</Text>
                    </View>
                </View>

                <View style={styles.row}>
                    <Ionicons name="call-outline" size={18} color="#16a34a" />
                    <View>
                        <Text style={styles.label}>Telefone</Text>
                        <Text style={styles.value}>{clientPhone}</Text>
                    </View>
                </View>

            </View>

            <TouchableOpacity style={styles.confirmar} onPress={confirmarAgendamento}>
                <Text style={styles.textoBotao}>Confirmar agendamento</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelar} onPress={() => router.back()}>
                <Text style={styles.textoCancelar}>Voltar</Text>
            </TouchableOpacity>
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
        fontSize: 24,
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
        padding: 16,
        borderRadius: 16,
        marginBottom: 24,
        gap: 14
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12
    },
    label: {
        fontSize: 11,
        color: '#94a3b8'
    },
    value: {
        fontSize: 15,
        color: '#fff',
        fontWeight: '600'
    },
    confirmar: {
        backgroundColor: '#16a34a',
        padding: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginBottom: 12
    },
    textoBotao: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    cancelar: {
        alignItems: 'center',
        padding: 10
    },
    textoCancelar: {
        color: '#94a3b8',
        fontSize: 14
    }
});
