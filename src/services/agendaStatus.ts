import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

export type AgendaStatus = {
    aberta: boolean;
    inicio: string;
    fim: string;
    mensagem?: string;
};

export async function verificarAgenda(): Promise<{
    liberada: boolean;
    mensagem?: string;
}> {
    try {
        const ref = doc(db, 'config', 'agenda');
        const snap = await getDoc(ref);

        if (!snap.exists()) {
            return { liberada: true }; // default aberto
        }

        const data = snap.data() as AgendaStatus;

        if (!data.aberta) {
            return { liberada: false, mensagem: data.mensagem || 'Agenda fechada' };
        }

        const hoje = new Date().toISOString().split('T')[0];

        if (data.inicio && hoje < data.inicio) {
            return { liberada: false, mensagem: 'Agenda ainda não foi aberta' };
        }

        if (data.fim && hoje > data.fim) {
            return { liberada: false, mensagem: 'Agenda encerrada' };
        }

        return { liberada: true };

    } catch (e) {
        console.log('Erro verificar agenda:', e);
        return { liberada: true }; // fallback
    }
}
