import { Alert, Linking } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import * as Application from 'expo-application';

function versionToNumber(version: string) {
    return Number(version.replace(/\./g, ''));
}

export async function verificarVersaoApp() {
    try {
        const versaoLocal =
            Application.nativeApplicationVersion || '1.0.0';
        //const versaoLocal = '1.0.0';
        const versaoLocalNumero = versionToNumber(versaoLocal);

        console.log('Versão local:', versaoLocal);

        const ref = doc(db, 'config', 'appVersion');
        const snap = await getDoc(ref);

        if (!snap.exists()) return;

        const data = snap.data();

        const versaoRemota = Number(data.version);
        const apkUrl = data.apkUrl;
        const mensagem =
            data.mensagem || 'Nova versão disponível';

        console.log('Versão remota:', versaoRemota);

        if (versaoRemota > versaoLocalNumero) {
            Alert.alert(
                'Atualização disponível',
                mensagem,
                [
                    {
                        text: 'Depois',
                        style: 'cancel'
                    },
                    {
                        text: 'Atualizar',
                        onPress: async () => {
                            if (apkUrl) {
                                await Linking.openURL(apkUrl);
                            }
                        }
                    }
                ]
            );
        }

    } catch (error) {
        console.log(
            'Erro ao verificar versão:',
            error
        );
    }
}