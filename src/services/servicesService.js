import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';

export async function getServices() {
    const querySnapshot = await getDocs(collection(db, 'services'));
    const services = [];

    querySnapshot.forEach((doc) => {
        services.push({
            id: doc.id,
            ...doc.data(),
        });
    });

    return services;
}
