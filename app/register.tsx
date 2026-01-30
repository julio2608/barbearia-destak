git add.
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useState } from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { auth, db } from '../src/services/firebase';
import { useRouter } from 'expo-router';
import { doc, setDoc } from 'firebase/firestore';

export default function Register() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [loading, setLoading] = useState(false);

    const router = useRouter();

    async function registrar() {
        if (!email || !senha) {
            Alert.alert("Erro", "Preencha email e senha");
            return;
        }

        if (senha.length < 6) {
            Alert.alert("Erro", "A senha deve ter no mínimo 6 caracteres");
            return;
        }

        try {
            setLoading(true);

            // 🔐 Cria usuário
            const userCred = await createUserWithEmailAndPassword(
                auth,
                email.trim(),
                senha
            );

            // 📩 Envia email de verificação
            await sendEmailVerification(userCred.user);

            const uid = userCred.user.uid;

            // 💾 Cria perfil
            await setDoc(doc(db, 'users', uid), {
                uid,
                email: email.trim(),
                nome: '',
                telefone: '',
                role: 'user',
                status: 'pending',
                createdAt: new Date()
            });

            Alert.alert(
                'Verificação necessária',
                'Enviamos um email para confirmação.\n\nVerifique:\n• Caixa de entrada\n• Spam\n• Promoções'
            );

            // 👉 vai para tela de verificação
            router.replace('/emailPendente');

        } catch (e: any) {
            let msg = "Erro ao criar conta";

            if (e.code === 'auth/email-already-in-use') msg = "Email já cadastrado";
            if (e.code === 'auth/invalid-email') msg = "Email inválido";
            if (e.code === 'auth/weak-password') msg = "Senha fraca (mínimo 6 caracteres)";
            if (e.code === 'auth/network-request-failed') msg = "Sem conexão com a internet";

            Alert.alert("Erro", msg);
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Criar conta</Text>

            <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <TextInput
                style={styles.input}
                placeholder="Senha"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry
            />

            <TouchableOpacity style={styles.botao} onPress={registrar} disabled={loading}>
                <Text style={styles.botaoTexto}>
                    {loading ? 'Criando...' : 'Registrar'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.replace('/login')}>
                <Text style={styles.link}>Já tenho conta</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
        backgroundColor: '#0f172a'
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 24,
        textAlign: 'center',
        color: '#fff'
    },
    input: {
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 14,
        marginBottom: 12
    },
    botao: {
        backgroundColor: '#16a34a',
        padding: 14,
        borderRadius: 10,
        alignItems: 'center'
    },
    botaoTexto: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    link: {
        marginTop: 18,
        color: '#60a5fa',
        textAlign: 'center',
        fontSize: 14
    }
});
