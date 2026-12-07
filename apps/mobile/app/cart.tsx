import type {
  CreatePublicOrderInput,
  PublicDiningTable,
} from "@hojaverde/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useCart } from "../src/cart/CartContext";
import { PublicPage } from "../src/components/PublicPage";
import { createPublicOrder } from "../src/services/ordersApi";
import {
  getPublicDiningTables,
  getPublicPendingTableOrders,
} from "../src/services/publicApi";
import { colors, spacing } from "../src/theme";

const menuBackground = require("../assets/menu/menu-background.png");
const tableNumbers = Array.from({ length: 12 }, (_, index) => index + 1);

export default function CartScreen() {
  const {
    lines,
    itemCount,
    changeQuantity,
    setSpecialInstructions,
    clearCart,
  } = useCart();
  const queryClient = useQueryClient();
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(
    null,
  );
  const idempotencyKey = useRef<string | null>(null);
  const tablesQuery = useQuery({
    queryKey: ["public-tables"],
    queryFn: getPublicDiningTables,
    staleTime: 60_000,
  });
  const pendingTableOrdersQuery = useQuery({
    queryKey: ["public-pending-table-orders"],
    queryFn: getPublicPendingTableOrders,
    refetchInterval: 5_000,
  });
  const tablesByNumber = useMemo(() => {
    const tables = new Map<number, PublicDiningTable>();
    for (const table of tablesQuery.data ?? []) {
      const match = /^(?:mesa\s*)?0*(\d{1,2})$/i.exec(table.code.trim());
      const number = match ? Number(match[1]) : null;
      if (number && number <= 12 && !tables.has(number)) {
        tables.set(number, table);
      }
    }
    return tables;
  }, [tablesQuery.data]);
  const pendingOrdersByTable = useMemo(() => {
    const orders = new Map<
      string,
      NonNullable<typeof pendingTableOrdersQuery.data>
    >();
    for (const order of pendingTableOrdersQuery.data ?? []) {
      orders.set(order.tableId, [...(orders.get(order.tableId) ?? []), order]);
    }
    return orders;
  }, [pendingTableOrdersQuery.data]);
  const selectedTable =
    selectedTableNumber === null
      ? undefined
      : tablesByNumber.get(selectedTableNumber);
  const selectedPendingOrders = selectedTable
    ? (pendingOrdersByTable.get(selectedTable.id) ?? [])
    : [];
  const total = lines.reduce(
    (sum, line) => sum + Number(line.unitPrice) * line.quantity,
    0,
  );

  const orderMutation = useMutation({
    mutationFn: (input: CreatePublicOrderInput) => createPublicOrder(input),
    onSuccess: () => {
      clearCart();
      idempotencyKey.current = null;
      void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({
        queryKey: ["public-pending-table-orders"],
      });
    },
  });

  const submitOrder = () => {
    const table =
      selectedTableNumber === null
        ? undefined
        : tablesByNumber.get(selectedTableNumber);
    if (!table || lines.length === 0 || orderMutation.isPending) return;

    idempotencyKey.current ??= `public-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}`;
    orderMutation.mutate({
      tableId: table.id,
      idempotencyKey: idempotencyKey.current,
      items: lines.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity.toFixed(3),
        specialInstructions: line.specialInstructions.trim() || undefined,
      })),
    });
  };

  return (
    <PublicPage
      activeTab="cart"
      appearance="forest"
      backgroundImage={menuBackground}
      showTopNavigation={false}
    >
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Text style={styles.title}>Tu carrito</Text>
        <Text style={styles.subtitle}>
          Revisa tu pedido y elige la mesa para enviarlo a cocina.
        </Text>
      </View>

      {orderMutation.data ? (
        <View style={styles.panel}>
          <Text style={styles.successTitle}>¡Pedido enviado!</Text>
          <Text style={styles.body}>
            Orden #{orderMutation.data.orderNo} registrada para{" "}
            {orderMutation.data.tableId
              ? (tablesQuery.data?.find(
                  (table) => table.id === orderMutation.data?.tableId,
                )?.code ?? `Mesa ${selectedTableNumber ?? ""}`)
              : `Mesa ${selectedTableNumber ?? ""}`}
            . Ya aparece en el panel administrativo.
          </Text>
          <Link href="/menu" asChild>
            <Pressable accessibilityRole="link" style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Volver al menú</Text>
            </Pressable>
          </Link>
        </View>
      ) : lines.length === 0 ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Tu carrito está vacío</Text>
          <Text style={styles.body}>
            Agrega platos desde el menú para crear una orden.
          </Text>
          <Link href="/menu" asChild>
            <Pressable accessibilityRole="link" style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Explorar menú</Text>
            </Pressable>
          </Link>
        </View>
      ) : (
        <>
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Platos ({itemCount})</Text>
            {lines.map((line) => (
              <View key={line.menuItemId} style={styles.line}>
                <View style={styles.lineTop}>
                  <View style={styles.lineInfo}>
                    <Text style={styles.itemName}>{line.name}</Text>
                    <Text style={styles.muted}>
                      {formatPrice(Number(line.unitPrice))} cada uno
                    </Text>
                  </View>
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityLabel={`Quitar una unidad de ${line.name}`}
                      accessibilityRole="button"
                      onPress={() => changeQuantity(line.menuItemId, -1)}
                      style={styles.stepButton}
                    >
                      <Text style={styles.stepText}>−</Text>
                    </Pressable>
                    <Text style={styles.quantity}>{line.quantity}</Text>
                    <Pressable
                      accessibilityLabel={`Agregar una unidad de ${line.name}`}
                      accessibilityRole="button"
                      onPress={() => changeQuantity(line.menuItemId, 1)}
                      style={styles.stepButton}
                    >
                      <Text style={styles.stepText}>+</Text>
                    </Pressable>
                  </View>
                </View>
                <TextInput
                  accessibilityLabel={`Petición especial para ${line.name}`}
                  autoCapitalize="sentences"
                  autoCorrect
                  keyboardType="default"
                  maxLength={500}
                  multiline
                  onChangeText={(value) =>
                    setSpecialInstructions(line.menuItemId, value)
                  }
                  placeholder="Petición para cocina (opcional), por ejemplo: sin cebolla"
                  placeholderTextColor="rgba(218, 228, 210, 0.62)"
                  style={styles.requestInput}
                  value={line.specialInstructions}
                />
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total estimado</Text>
              <Text style={styles.total}>{formatPrice(total)}</Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Selecciona tu mesa</Text>
            {tablesQuery.isLoading ? (
              <Text style={styles.body}>Cargando mesas disponibles…</Text>
            ) : tablesQuery.isError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {tablesQuery.error instanceof Error
                  ? tablesQuery.error.message
                  : "No se pudieron cargar las mesas."}
              </Text>
            ) : (
              <>
                <View style={styles.tableGrid}>
                  {tableNumbers.map((number) => {
                    const table = tablesByNumber.get(number);
                    const selected = selectedTableNumber === number;
                    const hasPendingOrder = Boolean(
                      table && pendingOrdersByTable.has(table.id),
                    );
                    return (
                      <Pressable
                        accessibilityLabel={`Mesa ${number}${hasPendingOrder ? ", con pedido pendiente" : ""}${table ? "" : ", no disponible"}`}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: !table, selected }}
                        disabled={!table}
                        key={number}
                        onPress={() => setSelectedTableNumber(number)}
                        style={[
                          styles.tableButton,
                          selected && styles.selectedTableButton,
                          hasPendingOrder && styles.pendingTableButton,
                          selected &&
                            hasPendingOrder &&
                            styles.pendingSelectedTableButton,
                          !table && styles.unavailableTableButton,
                        ]}
                      >
                        <Text
                          style={[
                            styles.tableButtonText,
                            selected && styles.selectedTableText,
                            hasPendingOrder && styles.pendingTableText,
                            !table && styles.unavailableTableText,
                          ]}
                        >
                          {number}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {pendingTableOrdersQuery.isError ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    No se pudo consultar qué mesas tienen platos pendientes.
                    Puedes continuar con el pedido.
                  </Text>
                ) : null}
                {selectedTable ? (
                  <View style={styles.pendingTablePanel}>
                    <Text style={styles.pendingTableTitle}>
                      Pedido pendiente · Mesa {selectedTableNumber}
                    </Text>
                    {selectedPendingOrders.length === 0 ? (
                      <Text style={styles.body}>
                        Esta mesa no tiene platos pendientes.
                      </Text>
                    ) : (
                      selectedPendingOrders.map((order) => (
                        <View key={order.orderNo} style={styles.pendingOrder}>
                          <Text style={styles.pendingOrderNumber}>
                            Pedido #{order.orderNo}
                          </Text>
                          {order.items.map((item) => (
                            <View key={item.id} style={styles.pendingOrderItem}>
                              <Text style={styles.pendingItemName}>
                                {item.itemNameSnapshot} × {item.quantity}
                              </Text>
                              {item.specialInstructions ? (
                                <Text style={styles.pendingItemRequest}>
                                  Petición: {item.specialInstructions}
                                </Text>
                              ) : null}
                            </View>
                          ))}
                        </View>
                      ))
                    )}
                  </View>
                ) : null}
                {tablesByNumber.size < 12 ? (
                  <Text style={styles.muted}>
                    Las mesas no habilitadas deben configurarse en el panel
                    administrativo.
                  </Text>
                ) : null}
              </>
            )}
            {orderMutation.isError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {orderMutation.error instanceof Error
                  ? orderMutation.error.message
                  : "No se pudo enviar el pedido. Inténtalo nuevamente."}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={
                selectedTableNumber === null ||
                !tablesByNumber.has(selectedTableNumber) ||
                orderMutation.isPending ||
                tablesQuery.isLoading ||
                tablesQuery.isError
              }
              onPress={submitOrder}
              style={[
                styles.primaryButton,
                (selectedTableNumber === null ||
                  !tablesByNumber.has(selectedTableNumber) ||
                  orderMutation.isPending ||
                  tablesQuery.isLoading ||
                  tablesQuery.isError) &&
                  styles.disabledButton,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {orderMutation.isPending ? "Enviando pedido…" : "Enviar pedido"}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </PublicPage>
  );
}

function formatPrice(amount: number) {
  return `$${amount.toLocaleString("es-CO")} COP`;
}

const styles = StyleSheet.create({
  hero: {
    alignItems: "center",
    paddingBottom: spacing.md,
    paddingTop: spacing.md,
  },
  title: { color: colors.forestText, fontSize: 32, fontWeight: "700" },
  subtitle: {
    color: colors.forestMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
    textAlign: "center",
  },
  panel: {
    backgroundColor: "rgba(12, 35, 22, 0.93)",
    borderColor: "rgba(183, 199, 181, 0.35)",
    borderRadius: 20,
    borderWidth: 1,
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  panelTitle: { color: colors.forestText, fontSize: 19, fontWeight: "700" },
  successTitle: { color: colors.forestAccent, fontSize: 23, fontWeight: "700" },
  body: { color: colors.forestMuted, fontSize: 14, lineHeight: 21 },
  line: {
    borderTopColor: "rgba(183, 199, 181, 0.22)",
    borderTopWidth: 1,
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  lineTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  lineInfo: { flex: 1, gap: 4 },
  itemName: { color: colors.forestText, fontSize: 15, fontWeight: "700" },
  muted: { color: colors.forestMuted, fontSize: 12, lineHeight: 18 },
  stepper: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  stepButton: {
    alignItems: "center",
    backgroundColor: "rgba(183, 199, 181, 0.16)",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  stepText: { color: colors.forestAccent, fontSize: 21, fontWeight: "700" },
  quantity: {
    color: colors.forestText,
    fontSize: 15,
    minWidth: 20,
    textAlign: "center",
  },
  totalRow: {
    alignItems: "center",
    borderTopColor: "rgba(183, 199, 181, 0.35)",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: spacing.md,
  },
  totalLabel: { color: colors.forestText, fontSize: 15, fontWeight: "700" },
  total: { color: colors.forestAccent, fontSize: 17, fontWeight: "800" },
  tableGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tableButton: {
    alignItems: "center",
    backgroundColor: "rgba(183, 199, 181, 0.12)",
    borderColor: "rgba(183, 199, 181, 0.32)",
    borderRadius: 13,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: "22%",
  },
  selectedTableButton: {
    backgroundColor: colors.forestAccent,
    borderColor: colors.forestAccent,
  },
  pendingTableButton: { backgroundColor: "#F4D47B", borderColor: "#F4D47B" },
  pendingSelectedTableButton: { borderColor: "#FFE39A", borderWidth: 2 },
  unavailableTableButton: { opacity: 0.36 },
  tableButtonText: {
    color: colors.forestText,
    fontSize: 16,
    fontWeight: "700",
  },
  pendingTableText: { color: "#3C3218" },
  selectedTableText: { color: colors.forest },
  unavailableTableText: { textDecorationLine: "line-through" },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.forestAccent,
    borderRadius: 14,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  primaryButtonText: { color: colors.forest, fontWeight: "800" },
  requestInput: {
    backgroundColor: "rgba(183, 199, 181, 0.12)",
    borderColor: "rgba(183, 199, 181, 0.3)",
    borderRadius: 12,
    borderWidth: 1,
    color: colors.forestText,
    fontSize: 13,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    textAlignVertical: "top",
  },
  pendingTablePanel: {
    backgroundColor: "rgba(244, 212, 123, 0.12)",
    borderColor: "rgba(244, 212, 123, 0.65)",
    borderRadius: 14,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.sm,
  },
  pendingTableTitle: { color: "#FFE39A", fontSize: 14, fontWeight: "800" },
  pendingOrder: {
    borderTopColor: "rgba(244, 212, 123, 0.3)",
    borderTopWidth: 1,
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  pendingOrderNumber: {
    color: colors.forestText,
    fontSize: 12,
    fontWeight: "700",
  },
  pendingOrderItem: { gap: 2 },
  pendingItemName: {
    color: colors.forestText,
    fontSize: 13,
    fontWeight: "600",
  },
  pendingItemRequest: { color: "#FFE39A", fontSize: 12, lineHeight: 17 },
  disabledButton: { opacity: 0.45 },
  error: { color: "#FFB1A8", fontSize: 13, lineHeight: 20 },
});
