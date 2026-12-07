import { Stack } from "expo-router";
import { RouteGate } from "../../src/auth/RouteGate";

export default function KitchenLayout() {
  return (
    <RouteGate allowedRole="cook">
      <Stack screenOptions={{ headerShown: false }} />
    </RouteGate>
  );
}
