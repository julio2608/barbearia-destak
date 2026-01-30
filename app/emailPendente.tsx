import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { auth } from '../src/services/firebase';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { useRouter } from 'expo-router';

export default function EmailPendente() {
    const router = useRouter();

    async function reenviarEmail() {
        const user = auth.currentUser;

        if (!user) {
            Alert.alert('Erro', 'Usuário não autenticado');
            return;
        }

        try {
            await sendEmailVerification(user);
            Alert.alert(
                'Email reenviado',
                'Enviamos novamente o email de verificação.\n\nVerifique também:\n• Caixa de spam\n• Aba promoções\n• Lixo eletrônico'
            );
        } catch (e) {
            Alert.alert('Erro', 'Erro ao reenviar email');
        }
    }

    async function verificarNovamente() {
        const user = auth.currentUser;

        if (!user) return;

        try {
            await user.reload();

            if (user.emailVerified) {
                Alert.alert('Sucesso', 'Email verificado com sucesso!');
                router.replace('/login');
            } else {
                Alert.alert(
                    'Ainda não verificado',
                    'Seu email ainda não foi confirmado.\n\nVerifique sua caixa de entrada, spam ou promoções.'
                );
            }
        } catch {
            Alert.alert('Erro', 'Erro ao verificar status do email');
        }
    }

    async function sair() {
        await signOut(auth);
        router.replace('/login');
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Confirmação de email</Text>

            <Text style={styles.text}>
                Enviamos um email de verificação para seu endereço.
            </Text>

            <Text style={styles.alert}>
                ⚠️ IMPORTANTE:
                {'\n'}Verifique também:
                {'\n'}• Caixa de spam
                {'\n'}• Aba promoções
                {'\n'}• Lixo eletrônico
            </Text>

            <TouchableOpacity style={styles.btnPrimary} onPress={reenviarEmail}>
                <Text style={styles.btnText}>Reenviar email</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnSecondary} onPress={verificarNovamente}>
                <Text style={styles.btnTextSecondary}>Já verifiquei o email</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={sair}>
                <Text style={styles.link}>Sair</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#020617',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 14
    },
    text: {
        color: '#cbd5e1',
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 10
    },
    alert: {
        color: '#facc15',
        fontSize: 13,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20
    },
    btnPrimary: {
        backgroundColor: '#16a34a',
        padding: 14,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginBottom: 10
    },
    btnSecondary: {
        backgroundColor: '#0f172a',
        padding: 14,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#1e293b',
        marginBottom: 16
    },
    btnText: {
        color: '#fff',
        fontWeight: 'bold'
    },
    btnTextSecondary: {
        color: '#e5e7eb',
        fontWeight: '600'
    },
    link: {
        color: '#60a5fa',
        marginTop: 10
    }
});
