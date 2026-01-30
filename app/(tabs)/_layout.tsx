import { Tabs } from 'expo-router';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

export default function TabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#16a34a',
                tabBarInactiveTintColor: '#9ca3af',
                tabBarStyle: {
                    backgroundColor: '#0f172a',
                    borderTopWidth: 0,
                    height: 60,
                    paddingBottom: 6,
                    paddingTop: 6
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '600'
                }
            }}
        >

            {/* 📋 Catálogo */}
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Serviços',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialIcons name="storefront" size={size} color={color} />
                    )
                }}
            />

            {/* 📅 Agendar */}
            <Tabs.Screen
                name="servicos"
                options={{
                    title: 'Agendar',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="calendar-outline" size={size} color={color} />
                    )
                }}
            />

            {/* 📆 Marcações */}
            <Tabs.Screen
                name="marcacoes"
                options={{
                    title: 'Marcações',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="list-outline" size={size} color={color} />
                    )
                }}
            />

            {/* 👤 Perfil */}
            <Tabs.Screen
                name="perfil"
                options={{
                    title: 'Perfil',
                    tabBarIcon: ({ color, size }) => (
                        <FontAwesome5 name="user" size={size} color={color} />
                    )
                }}
            />

            {/* 🔒 Fluxo interno (oculto) */}
            <Tabs.Screen name="data" options={{ href: null }} />
            <Tabs.Screen name="agendar" options={{ href: null }} />
            <Tabs.Screen name="cliente" options={{ href: null }} />
            <Tabs.Screen name="confirmar" options={{ href: null }} />

        </Tabs>
    );
}
