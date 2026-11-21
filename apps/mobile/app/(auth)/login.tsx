import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function LoginScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <Text>HojaVerde</Text>
      <Link href="/(waiter)/tables">Abrir módulo mesero</Link>
      <Link href="/(kitchen)/board">Abrir módulo cocina</Link>
    </View>
  );
}
