import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { db } from '../../src/services/firebase';
import { doc, getDoc } from 'firebase/firestore';

/* 🇧🇷 Locale */
LocaleConfig.locales['pt-br'] = {
    monthNames: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    monthNamesShort: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    dayNames: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
    dayNamesShort: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    today: 'Hoje'
};
LocaleConfig.defaultLocale = 'pt-br';

export default function Data() {
    const params = useLocalSearchParams();
    const router = useRouter();

    const serviceId = params.serviceId as string | undefined;
    const serviceName = params.serviceName as string | undefined;
    const duracao = params.duracao as string | undefined;
    const preco = params.preco as string | undefined;

    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [marked, setMarked] = useState<any>({});
    const [agendaAberta, setAgendaAberta] = useState<boolean>(false);
    const [mensagemFechada, setMensagemFechada] = useState<string>('Agenda fechada');

    useEffect(() => {
        carregarConfigAgenda();
    }, []);

    /* ================= FIRESTORE ================= */

    async function carregarConfigAgenda() {
        try {
            const ref = doc(db, 'config', 'agenda');
            const snap = await getDoc(ref);

            if (!snap.exists()) return;

            const data = snap.data();

            const aberta = !!data.aberta;
            const diasMax = data.diasMaxAgendamento || 30;
            const datasAbertas: string[] = data.datasAbertas || [];
            const datasFechadas: string[] = data.datasFechadas || [];

            setAgendaAberta(aberta);
            setMensagemFechada(data.mensagem || 'Agenda fechada');

            gerarCalendario(aberta, diasMax, datasAbertas, datasFechadas);

        } catch (e) {
            console.log('Erro agenda config:', e);
        }
    }

    /* ================= CALENDAR ================= */

    function gerarCalendario(
        aberta: boolean,
        diasMax: number,
        abertas: string[],
        fechadas: string[]
    ) {
        const hoje = new Date();
        const hojeISO = hoje.toISOString().split('T')[0];
        const marcacoes: any = {};

        for (let i = 0; i <= diasMax; i++) {
            const d = new Date(hoje);
            d.setDate(hoje.getDate() + i);
            const iso = d.toISOString().split('T')[0];

            let pode = aberta;

            if (fechadas.includes(iso)) pode = false;
            if (abertas.includes(iso)) pode = true;

            if (pode) {
                marcacoes[iso] = {
                    customStyles: {
                        container: { backgroundColor: '#16a34a' },
                        text: { color: '#fff', fontWeight: 'bold' }
                    }
                };
            } else {
                marcacoes[iso] = {
                    customStyles: {
                        container: { backgroundColor: '#1e293b' },
                        text: { color: '#94a3b8' }
                    },
                    disabled: true,
                    disableTouchEvent: true
                };
            }
        }

        // 🔒 trava tudo fora do range permitido
        marcacoes[hojeISO] = marcacoes[hojeISO] || {};

        setMarked(marcacoes);
    }

    /* ================= FLOW ================= */

    function continuar() {
        if (!agendaAberta) {
            Alert.alert('Agenda fechada', mensagemFechada);
            return;
        }

        if (!selectedDate) return;

        if (!serviceId || !serviceName || !duracao || !preco) {
            router.replace('/(tabs)/servicos');
            return;
        }

        router.push({
            pathname: '/(tabs)/agendar',
            params: {
                serviceId,
                serviceName,
                duracao,
                preco,
                date: selectedDate
            }
        });
    }

    /* ================= UI ================= */

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Escolha a data</Text>
            <Text style={styles.subtitle}>Somente datas verdes estão disponíveis</Text>

            {!agendaAberta && (
                <View style={styles.closedBox}>
                    <Text style={styles.closedText}>🚫 {mensagemFechada}</Text>
                </View>
            )}

            <View style={styles.calendarBox}>
                <Calendar
                    markingType="custom"
                    minDate={new Date().toISOString().split('T')[0]}
                    onDayPress={(day) => {
                        if (marked[day.dateString]?.disabled) return;
                        if (!agendaAberta) return;
                        setSelectedDate(day.dateString);
                    }}
                    markedDates={{
                        ...marked,
                        ...(selectedDate
                            ? {
                                [selectedDate]: {
                                    selected: true,
                                    selectedColor: '#16a34a'
                                }
                            }
                            : {})
                    }}
                    theme={{
                        calendarBackground: '#0f172a',
                        dayTextColor: '#fff',
                        textDisabledColor: '#475569',
                        arrowColor: '#16a34a',
                        monthTextColor: '#fff',
                        todayTextColor: '#22c55e'
                    }}
                />
            </View>

            {selectedDate && agendaAberta && (
                <TouchableOpacity style={styles.botao} onPress={continuar}>
                    <Text style={styles.botaoTexto}>Continuar</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#020617' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 10 },
    calendarBox: { backgroundColor: '#0f172a', borderRadius: 16, padding: 10 },
    closedBox: {
        backgroundColor: '#450a0a',
        borderRadius: 10,
        padding: 12,
        marginBottom: 12
    },
    closedText: { color: '#fecaca', fontWeight: 'bold', textAlign: 'center' },
    botao: {
        backgroundColor: '#16a34a',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20
    },
    botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
