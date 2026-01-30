import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useState } from 'react';
import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail
} from 'firebase/auth';
import { auth, db } from '../src/services/firebase';
import { useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';

export default function Login() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [loading, setLoading] = useState(false);

    const router = useRouter();

    // 🔐 LOGIN
    async function login() {
        if (!email || !senha) {
            Alert.alert("Erro", "Preencha email e senha");
            return;
        }

        try {
            setLoading(true);

            // autenticação
            const cred = await signInWithEmailAndPassword(
                auth,
                email.trim(),
                senha
            );

            console.log("LOGIN OK UID:", cred.user.uid);

            // buscar perfil
            const userRef = doc(db, 'users', cred.user.uid);
            const userSnap = await getDoc(userRef);

            if (!userSnap.exists()) {
                Alert.alert("Erro", "Perfil do usuário não encontrado");
                return;
            }

            const userData = userSnap.data();

            // redirecionamento por role
            if (userData.role === 'admin') {
                router.replace('/(admin)/agenda');
                console.log('Administrador entrou');
            } else {
                router.replace('/(tabs)');
                console.log('Usuário entrou');
            }

        } catch (e: any) {
            console.log("ERRO LOGIN:", e);

            let msg = "Erro ao fazer login";

            if (e.code === 'auth/user-not-found') msg = "Usuário não encontrado";
            if (e.code === 'auth/wrong-password') msg = "Senha incorreta";
            if (e.code === 'auth/invalid-email') msg = "Email inválido";
            if (e.code === 'auth/network-request-failed') msg = "Sem conexão com a internet";

            Alert.alert("Erro", msg);
        } finally {
            setLoading(false);
        }
    }

    // 📧 ESQUECI SENHA
    async function esquecerSenha() {
        if (!email) {
            Alert.alert("Erro", "Informe seu email para redefinir a senha");
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email.trim());

            Alert.alert(
                "Email enviado",
                "Enviamos um link de redefinição de senha para seu email."
            );
        } catch (e: any) {
            let msg = "Erro ao enviar email";

            if (e.code === 'auth/user-not-found') msg = "Email não cadastrado";
            if (e.code === 'auth/invalid-email') msg = "Email inválido";
            if (e.code === 'auth/network-request-failed') msg = "Sem conexão com a internet";

            Alert.alert("Erro", msg);
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Barbearia Destak - Romário</Text>
            <Text style={styles.subtitle}>Entrar</Text>

            <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#64748b"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <TextInput
                style={styles.input}
                placeholder="Senha"
                placeholderTextColor="#64748b"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry
            />

            <TouchableOpacity
                style={styles.botao}
                onPress={login}
                disabled={loading}
            >
                <Text style={styles.botaoTexto}>
                    {loading ? 'Entrando...' : 'Entrar'}
                </Text>
            </TouchableOpacity>

            {/* 🔑 ESQUECI SENHA */}
            <TouchableOpacity onPress={esquecerSenha}>
                <Text style={styles.link}>Esqueci minha senha</Text>
            </TouchableOpacity>

            {/* 🆕 REGISTRO */}
            <TouchableOpacity onPress={() => router.push('/register')}>
                <Text style={styles.link}>Criar conta</Text>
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
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 6
    },
    subtitle: {
        fontSize: 16,
        color: '#94a3b8',
        textAlign: 'center',
        marginBottom: 30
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
        alignItems: 'center',
        marginTop: 10
    },
    botaoTexto: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    link: {
        marginTop: 16,
        color: '#60a5fa',
        textAlign: 'center',
        fontSize: 14
    }
});
