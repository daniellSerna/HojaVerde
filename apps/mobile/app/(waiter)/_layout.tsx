import { Stack } from "expo-router";
import { RouteGate } from "../../src/auth/RouteGate";

export default function WaiterLayout() {
  return (
    <RouteGate allowedRole="waiter">
      <Stack screenOptions={{ headerShown: false }} />
    </RouteGate>
  );
}
