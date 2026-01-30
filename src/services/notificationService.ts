import * as Notifications from 'expo-notifications';

export async function scheduleAppointmentNotifications(
    dateISO: string,
    time: string,
    serviceName: string
) {
    // 🔐 permissão
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;

    const [year, month, day] = dateISO.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);

    const appointmentDate = new Date(
        year,
        month - 1,
        day,
        hour,
        minute,
        0
    );

    // ⏰ 30 minutos antes
    const reminderDate = new Date(appointmentDate.getTime() - 30 * 60 * 1000);

    // 🔔 Notificação 30 min antes
    await Notifications.scheduleNotificationAsync({
        content: {
            title: '⏰ Lembrete de agendamento',
            body: `Seu horário para ${serviceName} é em 30 minutos.`,
            sound: true,
        },
        trigger: {
            type: 'date',
            date: reminderDate
        }
    });

    // ✂️ Notificação na hora
    await Notifications.scheduleNotificationAsync({
        content: {
            title: '✂️ Hora do atendimento',
            body: `Seu horário para ${serviceName} é agora.`,
            sound: true,
        },
        trigger: {
            type: 'date',
            date: appointmentDate
        }
    });
}
