import type {
  Order,
  OrderItem,
  OrderItemStatus,
  TransitionOrderItemInput,
} from "@hojaverde/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSession } from "../auth/SessionContext";
import { getKitchenQueue, updateOrderItemStatus } from "../services/ordersApi";
import { colors, spacing } from "../theme";

const nextStatus: Partial<Record<OrderItemStatus, OrderItemStatus>> = {
  pending: "accepted",
  accepted: "preparing",
  preparing: "ready",
  ready: "served",
};

const statusLabels: Record<OrderItemStatus, string> = {
  pending: "Pendiente",
  accepted: "Aceptado",
  preparing: "En preparación",
  ready: "Listo",
  served: "Entregado",
  cancelled: "Cancelado",
};

function replaceItem(orders: Order[] | undefined, updatedItem: OrderItem) {
  return orders?.map((order) =>
    order.id === updatedItem.orderId
      ? {
          ...order,
          items: order.items.map((item) =>
            item.id === updatedItem.id ? updatedItem : item,
          ),
        }
      : order,
  );
}

export function OrderQueueScreen() {
  const { session, signOut } = useSession();
  const queryClient = useQueryClient();
  const token = session?.accessToken ?? "";
  const queryKey = ["kitchen-queue"];
  const query = useQuery({
    queryKey,
    queryFn: () => getKitchenQueue(token),
    enabled: Boolean(token),
    refetchInterval: 15_000,
  });
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      itemId,
      input,
    }: {
      orderId: string;
      itemId: string;
      input: TransitionOrderItemInput;
    }) => updateOrderItemStatus(token, orderId, itemId, input),
    onSuccess: (updatedItem, variables) => {
      setItemErrors((errors) => {
        const next = { ...errors };
        delete next[variables.itemId];
        return next;
      });
      queryClient.setQueryData<Order[]>(queryKey, (orders) =>
        replaceItem(orders, updatedItem),
      );
    },
    onError: (error, variables) => {
      setItemErrors((errors) => ({
        ...errors,
        [variables.itemId]:
          error instanceof Error ? error.message : "No se pudo actualizar.",
      }));
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>OPERACIÓN · COCINA</Text>
        <Text style={styles.title}>Cola de cocina</Text>
        <Text style={styles.description}>
          Cada línea de pedido mantiene su propio estado y versión.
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

      {query.isLoading ? (
        <Message title="Cargando pedidos">Consultando la cola de cocina.</Message>
      ) : query.isError ? (
        <Message title="No pudimos cargar los pedidos">
          {query.error instanceof Error
            ? query.error.message
            : "Revisa la conexión e inténtalo de nuevo."}
          <Pressable onPress={() => void query.refetch()} style={styles.retry}>
            <Text style={styles.retryText}>Intentar de nuevo</Text>
          </Pressable>
        </Message>
      ) : !query.data?.length ? (
        <Message title="Cola vacía">
          Los pedidos con líneas activas aparecerán aquí.
        </Message>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {query.data.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <Text style={styles.orderTitle}>Pedido {order.orderNo}</Text>
              {order.items.map((item) => {
                const next = nextStatus[item.status];
                const busy =
                  statusMutation.isPending &&
                  statusMutation.variables?.itemId === item.id;
                return (
                  <View key={item.id} style={styles.item}>
                    <View style={styles.lineHeading}>
                      <Text style={styles.itemName}>{item.itemNameSnapshot}</Text>
                      <Text style={styles.status}>{statusLabels[item.status]}</Text>
                    </View>
                    <Text style={styles.itemDetails}>
                      Cantidad {item.quantity} · Ronda {item.roundNo}
                    </Text>
                    {item.specialInstructions ? (
                      <Text style={styles.instructions}>
                        Nota: {item.specialInstructions}
                      </Text>
                    ) : null}
                    {next ? (
                      <Pressable
                        accessibilityRole="button"
                        disabled={statusMutation.isPending}
                        onPress={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            itemId: item.id,
                            input: { status: next, expectedVersion: item.version },
                          })
                        }
                        style={[styles.action, busy && styles.disabled]}
                      >
                        <Text style={styles.actionText}>
                          {busy ? "Actualizando…" : `Marcar: ${statusLabels[next]}`}
                        </Text>
                      </Pressable>
                    ) : null}
                    {["pending", "accepted", "preparing", "ready"].includes(item.status) ? (
                      <Pressable
                        accessibilityRole="button"
                        disabled={statusMutation.isPending}
                        onPress={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            itemId: item.id,
                            input: {
                              status: "cancelled",
                              expectedVersion: item.version,
                            },
                          })
                        }
                        style={styles.cancelAction}
                      >
                        <Text style={styles.cancelText}>Cancelar línea</Text>
                      </Pressable>
                    ) : null}
                    {itemErrors[item.id] ? (
                      <Text accessibilityRole="alert" style={styles.error}>
                        {itemErrors[item.id]}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
          <Pressable onPress={() => void query.refetch()} style={styles.refresh}>
            <Text style={styles.refreshText}>Actualizar cola</Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

function Message({ children, title }: { children: ReactNode; title: string }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.background, flex: 1, marginHorizontal: "auto", maxWidth: 760, width: "100%" },
  header: { backgroundColor: colors.green, padding: spacing.lg },
  eyebrow: { color: "#E1EBDD", fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  title: { color: colors.surface, fontSize: 29, fontWeight: "700", marginTop: spacing.sm },
  description: { color: "#E1EBDD", fontSize: 14, lineHeight: 21, marginTop: spacing.xs },
  logout: { alignSelf: "flex-start", marginTop: spacing.md },
  logoutText: { color: colors.surface, fontWeight: "700", textDecorationLine: "underline" },
  list: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xl },
  orderCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, padding: spacing.md },
  orderTitle: { color: colors.ink, fontSize: 20, fontWeight: "700" },
  item: { borderTopColor: colors.border, borderTopWidth: 1, gap: spacing.xs, marginTop: spacing.md, paddingTop: spacing.md },
  lineHeading: { alignItems: "flex-start", flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
  itemName: { color: colors.ink, flex: 1, fontSize: 17, fontWeight: "700" },
  status: { color: colors.green, fontSize: 13, fontWeight: "700" },
  itemDetails: { color: colors.muted, fontSize: 13 },
  instructions: { backgroundColor: colors.background, borderRadius: 10, color: colors.ink, fontSize: 13, lineHeight: 19, padding: spacing.sm },
  action: { alignItems: "center", backgroundColor: colors.green, borderRadius: 12, marginTop: spacing.sm, padding: spacing.sm },
  actionText: { color: colors.surface, fontSize: 13, fontWeight: "700" },
  cancelAction: { alignSelf: "flex-start", paddingVertical: spacing.xs },
  cancelText: { color: "#A12A25", fontSize: 12, fontWeight: "700" },
  disabled: { opacity: 0.6 },
  error: { color: "#A12A25", fontSize: 13, lineHeight: 20 },
  message: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, margin: spacing.lg, padding: spacing.lg },
  messageTitle: { color: colors.ink, fontSize: 18, fontWeight: "700" },
  messageText: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: spacing.sm },
  retry: { alignSelf: "flex-start", backgroundColor: colors.greenSoft, borderRadius: 12, marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  retryText: { color: colors.green, fontWeight: "700" },
  refresh: { alignItems: "center", padding: spacing.md },
  refreshText: { color: colors.green, fontWeight: "700" },
});
