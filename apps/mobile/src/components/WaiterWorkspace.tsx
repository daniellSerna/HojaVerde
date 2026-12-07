import { createOrder, getOrders } from "../services/ordersApi";
import { getTables } from "../services/managerApi";
import { getAvailableDishes } from "../services/publicApi";
import { useSession } from "../auth/SessionContext";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { CreateOrderInput } from "@hojaverde/contracts";
import { colors, spacing } from "../theme";

type DraftLine = { menuItemId: string; quantity: number };

export function WaiterWorkspace() {
  const { session, signOut } = useSession();
  const queryClient = useQueryClient();
  const token = session?.accessToken ?? "";
  const [tableId, setTableId] = useState<string | null>(null);
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [notes, setNotes] = useState("");

  const tablesQuery = useQuery({
    queryKey: ["waiter-tables"],
    queryFn: () => getTables(token),
    enabled: Boolean(token),
  });
  const menuQuery = useQuery({
    queryKey: ["waiter-menu"],
    queryFn: () => getAvailableDishes(),
    enabled: Boolean(token),
  });
  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: () => getOrders(token),
    enabled: Boolean(token),
  });
  const createMutation = useMutation({
    mutationFn: (input: CreateOrderInput) => createOrder(token, input),
    onSuccess: () => {
      setLines([]);
      setNotes("");
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  const changeQuantity = (menuItemId: string, delta: number) => {
    setLines((current) => {
      const line = current.find((item) => item.menuItemId === menuItemId);
      if (!line && delta > 0) return [...current, { menuItemId, quantity: 1 }];
      return current
        .map((item) =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0);
    });
  };

  const submitOrder = () => {
    if (!tableId || !lines.length) return;
    createMutation.mutate({
      tableId,
      notes: notes.trim() || null,
      items: lines.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: `${line.quantity.toFixed(3)}`,
      })),
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>MÓDULO MESERO</Text>
        <Text style={styles.title}>Hola, {session?.user.displayName}</Text>
        <Text style={styles.description}>
          Selecciona una mesa, agrega platos disponibles y registra el pedido.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            signOut();
            queryClient.clear();
          }}
          style={styles.logout}
        >
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>1. Selecciona una mesa</Text>
        {tablesQuery.isError ? (
          <ErrorText error={tablesQuery.error} />
        ) : !tablesQuery.data?.length ? (
          <Text style={styles.helper}>
            {tablesQuery.isLoading
              ? "Cargando mesas…"
              : "No hay mesas activas disponibles."}
          </Text>
        ) : (
          <View style={styles.choices}>
            {tablesQuery.data
              .filter((table) => !table.deletedAt)
              .map((table) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: tableId === table.id }}
                  key={table.id}
                  onPress={() => setTableId(table.id)}
                  style={[
                    styles.choice,
                    tableId === table.id && styles.selectedChoice,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      tableId === table.id && styles.selectedChoiceText,
                    ]}
                  >
                    {table.code}
                  </Text>
                  {table.capacity ? (
                    <Text style={styles.choiceMeta}>{table.capacity} lugares</Text>
                  ) : null}
                </Pressable>
              ))}
          </View>
        )}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>2. Agrega platos</Text>
        {menuQuery.isError ? (
          <ErrorText error={menuQuery.error} />
        ) : menuQuery.isLoading ? (
          <Text style={styles.helper}>Cargando menú disponible…</Text>
        ) : menuQuery.data?.length ? (
          menuQuery.data.map((dish) => {
            const quantity =
              lines.find((line) => line.menuItemId === dish.id)?.quantity ?? 0;
            return (
              <View key={dish.id} style={styles.dishRow}>
                <View style={styles.dishInfo}>
                  <Text style={styles.dishName}>{dish.name}</Text>
                  {dish.categoryName ? (
                    <Text style={styles.helper}>{dish.categoryName}</Text>
                  ) : null}
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    accessibilityLabel={`Quitar ${dish.name}`}
                    accessibilityRole="button"
                    disabled={quantity === 0}
                    onPress={() => changeQuantity(dish.id, -1)}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepText}>−</Text>
                  </Pressable>
                  <Text style={styles.quantity}>{quantity}</Text>
                  <Pressable
                    accessibilityLabel={`Agregar ${dish.name}`}
                    accessibilityRole="button"
                    onPress={() => changeQuantity(dish.id, 1)}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepText}>+</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.helper}>No hay platos disponibles en el menú.</Text>
        )}
        <TextInput
          accessibilityLabel="Notas para cocina"
          onChangeText={setNotes}
          placeholder="Notas para cocina (opcional)"
          style={[styles.input, styles.multiline]}
          multiline
          value={notes}
        />
        {createMutation.isError ? <ErrorText error={createMutation.error} /> : null}
        <Pressable
          accessibilityRole="button"
          disabled={!tableId || !lines.length || createMutation.isPending}
          onPress={submitOrder}
          style={[
            styles.primaryButton,
            (!tableId || !lines.length || createMutation.isPending) &&
              styles.disabled,
          ]}
        >
          <Text style={styles.primaryText}>
            {createMutation.isPending ? "Registrando…" : "Crear pedido"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.panel}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Pedidos</Text>
          <Pressable onPress={() => void ordersQuery.refetch()}>
            <Text style={styles.refresh}>Actualizar</Text>
          </Pressable>
        </View>
        {ordersQuery.isError ? (
          <ErrorText error={ordersQuery.error} />
        ) : ordersQuery.isLoading ? (
          <Text style={styles.helper}>Cargando pedidos…</Text>
        ) : !ordersQuery.data?.length ? (
          <Text style={styles.helper}>Todavía no tienes pedidos.</Text>
        ) : (
          ordersQuery.data.map((order) => (
            <View key={order.id} style={styles.orderRow}>
              <Text style={styles.dishName}>
                Pedido {order.orderNo} · {orderStatusLabel(order.status)}
              </Text>
              <Text style={styles.helper}>
                {order.items.length} {order.items.length === 1 ? "línea" : "líneas"}
              </Text>
              {order.items.map((item) => (
                <Text key={item.id} style={styles.helper}>
                  {item.itemNameSnapshot} · {item.quantity} · {itemStatusLabel(item.status)}
                </Text>
              ))}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function orderStatusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: "Borrador",
    submitted: "Enviado",
    in_progress: "En preparación",
    ready: "Listo",
    served: "Entregado",
    closed: "Cerrado",
    cancelled: "Cancelado",
  };
  return labels[status] ?? status;
}

function itemStatusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "Pendiente",
    accepted: "Aceptado",
    preparing: "En preparación",
    ready: "Listo",
    served: "Entregado",
    cancelled: "Cancelado",
  };
  return labels[status] ?? status;
}

function ErrorText({ error }: { error: unknown }) {
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {error instanceof Error ? error.message : "Ocurrió un error inesperado."}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: { backgroundColor: colors.background, gap: spacing.md, marginHorizontal: "auto", maxWidth: 760, padding: spacing.lg, paddingBottom: spacing.xl, width: "100%" },
  hero: { backgroundColor: colors.green, borderRadius: 22, padding: spacing.lg },
  eyebrow: { color: "#E1EBDD", fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  title: { color: colors.surface, fontSize: 27, fontWeight: "700", marginTop: spacing.sm },
  description: { color: "#E1EBDD", fontSize: 14, lineHeight: 21, marginTop: spacing.xs },
  logout: { alignSelf: "flex-start", marginTop: spacing.md },
  logoutText: { color: colors.surface, fontWeight: "700", textDecorationLine: "underline" },
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: spacing.md, padding: spacing.md },
  sectionHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: "700" },
  helper: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  choice: { alignItems: "center", backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, minWidth: 72, padding: spacing.sm },
  selectedChoice: { backgroundColor: colors.green, borderColor: colors.green },
  choiceText: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  selectedChoiceText: { color: colors.surface },
  choiceMeta: { color: colors.muted, fontSize: 10, marginTop: 2 },
  dishRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", paddingVertical: spacing.sm },
  dishInfo: { flex: 1, gap: 2 },
  dishName: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  stepper: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  stepButton: { alignItems: "center", backgroundColor: colors.greenSoft, borderRadius: 12, height: 36, justifyContent: "center", width: 36 },
  stepText: { color: colors.green, fontSize: 20, fontWeight: "700" },
  quantity: { color: colors.ink, minWidth: 20, textAlign: "center" },
  input: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, color: colors.ink, minHeight: 48, padding: spacing.md },
  multiline: { minHeight: 76, textAlignVertical: "top" },
  primaryButton: { alignItems: "center", backgroundColor: colors.green, borderRadius: 14, justifyContent: "center", minHeight: 48 },
  primaryText: { color: colors.surface, fontWeight: "700" },
  disabled: { opacity: 0.5 },
  error: { color: "#A12A25", fontSize: 13, lineHeight: 20 },
  refresh: { color: colors.green, fontSize: 13, fontWeight: "700" },
  orderRow: { borderTopColor: colors.border, borderTopWidth: 1, gap: spacing.xs, paddingTop: spacing.sm },
});
