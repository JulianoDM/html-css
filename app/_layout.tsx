import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Estoque Agro' }} />
        <Stack.Screen name="produto/novo" options={{ title: 'Novo produto' }} />
        <Stack.Screen name="produto/[id]" options={{ title: 'Editar produto' }} />
        <Stack.Screen name="scanner" options={{ title: 'Bipar código', presentation: 'modal' }} />
        <Stack.Screen name="importar" options={{ title: 'Importar planilha' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
