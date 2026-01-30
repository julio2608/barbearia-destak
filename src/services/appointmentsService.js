import { db } from './firebase';
import {
    doc,
    collection,
    runTransaction,
    serverTimestamp
} from 'firebase/firestore';

type AppointmentData = {
    serviceId: string;
    serviceName: string;
    date: string;   // YYYY-MM-DD
    time: string;   // HH:mm
    clientName: string;
    clientPhone: string;
    clientId: string;
    status: string;
};

export async function createAppointmentAtomic(data: AppointmentData) {
    const slotId = `${data.date}_${data.time}`;

    const slotRef = doc(db, 'slots', slotId);
    const appointmentRef = doc(collection(db, 'appointments'));

    await runTransaction(db, async (transaction) => {

        // 🔒 verifica se slot já existe
        const slotSnap = await transaction.get(slotRef);

        if (slotSnap.exists()) {
            throw new Error('HORARIO_OCUPADO');
        }

        // 🔐 cria lock do horário
        transaction.set(slotRef, {
            booked: true,
            createdAt: serverTimestamp()
        });

        // 📅 cria agendamento
        transaction.set(appointmentRef, {
            ...data,
            createdAt: serverTimestamp()
        });

    });
}
