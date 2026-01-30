import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../src/services/firebase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

type Appointment = {
    serviceName: string;
    date: string;
    time: string;
    status: 'confirmado' | 'realizado' | 'faltou';
    serviceValue?: number;
};

type Expense = {
    descricao: string;
    valor: number;
    data: string;
};

export default function Dashboard() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [todayRevenue, setTodayRevenue] = useState(0);
    const [todayExpense, setTodayExpense] = useState(0);
    const [todayProfit, setTodayProfit] = useState(0);
    const [todayCount, setTodayCount] = useState(0);

    const [monthRevenue, setMonthRevenue] = useState(0);
    const [monthExpense, setMonthExpense] = useState(0);
    const [monthProfit, setMonthProfit] = useState(0);
    const [monthCount, setMonthCount] = useState(0);

    const [nextAppointments, setNextAppointments] = useState<Appointment[]>([]);

    useEffect(() => {
        carregarDashboard();
    }, []);

    async function carregarDashboard() {
        try {
            setLoading(true);

            const snap = await getDocs(collection(db, 'appointments'));
            const expenseSnap = await getDocs(collection(db, 'expenses'));

            const apps: Appointment[] = [];
            const expenses: Expense[] = [];

            snap.forEach(d => apps.push(d.data() as Appointment));
            expenseSnap.forEach(d => expenses.push(d.data() as Expense));

            const now = new Date();
            const todayISO = now.toISOString().split('T')[0];
            const month = now.getMonth() + 1;
            const year = now.getFullYear();

            let tRev = 0, tExp = 0, tCnt = 0;
            let mRev = 0, mExp = 0, mCnt = 0;

            const upcoming: Appointment[] = [];

            for (const a of apps) {
                const [y, m, d] = a.date.split('-').map(Number);
                const [hh, mm] = a.time.split(':').map(Number);
                const appDate = new Date(y, m - 1, d, hh, mm);

                if (a.status === 'realizado') {
                    if (a.date === todayISO) {
                        tCnt++;
                        tRev += Number(a.serviceValue || 0);
                    }
                    if (y === year && m === month) {
                        mCnt++;
                        mRev += Number(a.serviceValue || 0);
                    }
                }

                if (appDate > now && a.status === 'confirmado') {
                    upcoming.push(a);
                }
            }

            for (const e of expenses) {
                if (e.data === todayISO) tExp += Number(e.valor || 0);
                const [ey, em] = e.data.split('-').map(Number);
                if (ey === year && em === month) mExp += Number(e.valor || 0);
            }

            upcoming.sort((a, b) => {
                const da = new Date(`${a.date}T${a.time}`);
                const dbb = new Date(`${b.date}T${b.time}`);
                return da.getTime() - dbb.getTime();
            });

            setTodayRevenue(tRev);
            setTodayExpense(tExp);
            setTodayProfit(tRev - tExp);
            setTodayCount(tCnt);

            setMonthRevenue(mRev);
            setMonthExpense(mExp);
            setMonthProfit(mRev - mExp);
            setMonthCount(mCnt);

            setNextAppointments(upcoming.slice(0, 5));

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }

    const onRefresh = async () => {
        setRefreshing(true);
        await carregarDashboard();
    };

    function formatMoney(v: number) {
        return `R$ ${v.toFixed(2).replace('.', ',')}`;
    }

    function formatDateBR(dateISO: string) {
        const [y, m, d] = dateISO.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
    }
    if (loading && !refreshing) {
        return (
            <View style={styles.loadingBox}>
                <Text style={styles.loadingText}>Carregando...</Text>
            </View>
        );
    }

    const lucroHojePositivo = todayProfit >= 0;
    const lucroMesPositivo = monthProfit >= 0;

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor="#22c55e"
                />
            }
        >

            <Text style={styles.title}>Dashboard</Text>
            <Text style={styles.subtitle}>Financeiro e operação</Text>

            {/* HOJE */}
            <Text style={styles.sectionLabel}>Hoje</Text>
            <View style={styles.grid}>

                <View style={styles.rowCard}>
                    <Ionicons name="calendar-outline" size={18} color="#22c55e" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Atendimentos</Text>
                        <Text style={styles.rowValue}>{todayCount}</Text>
                    </View>
                </View>

                <View style={styles.rowCard}>
                    <Ionicons name="cash-outline" size={18} color="#22c55e" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Faturamento</Text>
                        <Text style={styles.rowValue}>{formatMoney(todayRevenue)}</Text>
                    </View>
                </View>

                {/* 🔥 GASTOS → REDIRECIONA */}
                <TouchableOpacity
                    style={styles.rowCard}
                    onPress={() => router.push('/(admin)/lancamento-gastos')}
                >
                    <Ionicons name="remove-circle-outline" size={18} color="#f87171" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Gastos</Text>
                        <Text style={[styles.rowValue, { color: '#f87171' }]}>
                            {formatMoney(todayExpense)}
                        </Text>
                    </View>
                </TouchableOpacity>

                {/* 🔥 LUCRO DINÂMICO */}
                <View style={[
                    styles.rowCardProfit,
                    lucroHojePositivo ? styles.lucroPositivo : styles.lucroNegativo
                ]}>
                    <Ionicons
                        name={lucroHojePositivo ? "trending-up-outline" : "trending-down-outline"}
                        size={18}
                        color={lucroHojePositivo ? "#4ade80" : "#f87171"}
                    />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Lucro</Text>
                        <Text style={[
                            styles.rowValue,
                            { color: lucroHojePositivo ? "#4ade80" : "#f87171" }
                        ]}>
                            {formatMoney(todayProfit)}
                        </Text>
                    </View>
                </View>

            </View>

            {/* MÊS */}
            <Text style={styles.sectionLabel}>Mês</Text>
            <View style={styles.grid}>

                <View style={styles.rowCard}>
                    <Ionicons name="stats-chart-outline" size={18} color="#22c55e" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Atendimentos</Text>
                        <Text style={styles.rowValue}>{monthCount}</Text>
                    </View>
                </View>

                <View style={styles.rowCard}>
                    <Ionicons name="wallet-outline" size={18} color="#22c55e" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Faturamento</Text>
                        <Text style={styles.rowValue}>{formatMoney(monthRevenue)}</Text>
                    </View>
                </View>

                {/* 🔥 GASTOS → REDIRECIONA */}
                <TouchableOpacity
                    style={styles.rowCard}
                    onPress={() => router.push('/(admin)/lancamento-gastos')}
                >
                    <Ionicons name="remove-circle-outline" size={18} color="#f87171" />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Gastos</Text>
                        <Text style={[styles.rowValue, { color: '#f87171' }]}>
                            {formatMoney(monthExpense)}
                        </Text>
                    </View>
                </TouchableOpacity>

                {/* 🔥 LUCRO DINÂMICO */}
                <View style={[
                    styles.rowCardProfit,
                    lucroMesPositivo ? styles.lucroPositivo : styles.lucroNegativo
                ]}>
                    <Ionicons
                        name={lucroMesPositivo ? "trophy-outline" : "alert-circle-outline"}
                        size={18}
                        color={lucroMesPositivo ? "#4ade80" : "#f87171"}
                    />
                    <View style={styles.rowContent}>
                        <Text style={styles.rowLabel}>Lucro</Text>
                        <Text style={[
                            styles.rowValue,
                            { color: lucroMesPositivo ? "#4ade80" : "#f87171" }
                        ]}>
                            {formatMoney(monthProfit)}
                        </Text>
                    </View>
                </View>

            </View>

            {/* PRÓXIMOS */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Próximos atendimentos</Text>

                {nextAppointments.length === 0 && (
                    <Text style={styles.empty}>Nenhum agendamento futuro</Text>
                )}

                {nextAppointments.map((a, i) => (
                    <View key={i} style={styles.item}>
                        <Text style={styles.itemTitle}>{a.serviceName}</Text>
                        <Text style={styles.itemSub}>
                            {formatDateBR(a.date)} • {a.time}
                        </Text>
                    </View>
                ))}
            </View>

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#020617', padding: 16 },

    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 13, color: '#94a3b8', marginBottom: 12 },

    sectionLabel: {
        color: '#94a3b8',
        fontSize: 12,
        marginTop: 14,
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 1
    },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

    rowCard: {
        width: '48%',
        backgroundColor: '#0f172a',
        borderRadius: 14,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10
    },

    rowCardProfit: {
        width: '48%',
        borderRadius: 14,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1
    },

    lucroPositivo: {
        backgroundColor: '#022c22',
        borderColor: '#14532d'
    },

    lucroNegativo: {
        backgroundColor: '#3f1d1d',
        borderColor: '#7f1d1d'
    },

    rowContent: { flex: 1 },

    rowLabel: { color: '#94a3b8', fontSize: 11 },
    rowValue: { color: '#fff', fontSize: 15, fontWeight: 'bold' },

    section: { marginTop: 22 },
    sectionTitle: { fontSize: 17, fontWeight: 'bold', color: '#fff', marginBottom: 10 },

    empty: { color: '#64748b', fontSize: 12 },

    item: {
        backgroundColor: '#0f172a',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8
    },

    itemTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
    itemSub: { color: '#94a3b8', fontSize: 11 },

    loadingBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#020617'
    },

    loadingText: { color: '#94a3b8' }
});
