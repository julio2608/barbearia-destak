import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

export async function getHorarios(): Promise<string[]> {
    try {
        const ref = doc(db, 'config', 'horarios');
        const snap = await getDoc(ref);

        if (!snap.exists()) return [];

        const data = snap.data();
        if (!Array.isArray(data.horarios)) return [];

        return data.horarios.sort();
    } catch {
        return [];
    }
}
