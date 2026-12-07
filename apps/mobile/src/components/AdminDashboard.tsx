import type { Order, OrderItem } from "@hojaverde/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RouteGate } from "../auth/RouteGate";
import { useSession } from "../auth/SessionContext";
import { getTables } from "../services/managerApi";
import {
  getOrders,
  updateOrderItemStatus,
  updateOrderTotal,
} from "../services/ordersApi";
import { colors, spacing } from "../theme";

const menuBackground = require("../../assets/menu/menu-background.png");
const ordersQueryKey = ["admin-orders"];
const dashboardRoutes = [
  { label: "Platos", href: "/admin/menu" },
  { label: "Negocio", href: "/admin/business" },
  { label: "Equipo", href: "/admin/staff" },
] as const;

type PendingOrder = {
  order: Order;
  items: OrderItem[];
};

type PendingTable = {
  tableId: string | null;
  tableName: string;
  orders: PendingOrder[];
  itemCount: number;
};

type SoldOrderSummary = {
  order: Order;
  tableName: string;
  items: OrderItem[];
  quantity: number;
  subtotalCents: number;
  discountCents: number;
};

export function AdminDashboard() {
  return (
    <RouteGate allowedRole="manager">
      <AdminDashboardContent />
    </RouteGate>
  );
}

function AdminDashboardContent() {
  const { session, signOut } = useSession();
  const queryClient = useQueryClient();
  const token = session?.accessToken ?? "";
  const ordersQuery = useQuery({
    queryKey: ordersQueryKey,
    queryFn: () => getOrders(token),
    enabled: Boolean(token),
    refetchInterval: 15_000,
  });
  const tablesQuery = useQuery({
    queryKey: ["manager-tables"],
    queryFn: () => getTables(token),
    enabled: Boolean(token),
  });
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [totalDrafts, setTotalDrafts] = useState<Record<string, string>>({});
  const [totalErrors, setTotalErrors] = useState<Record<string, string>>({});
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const markSold = useMutation({
    mutationFn: ({
      orderId,
      itemId,
      expectedVersion,
    }: {
      orderId: string;
      itemId: string;
      expectedVersion: number;
    }) =>
      updateOrderItemStatus(token, orderId, itemId, {
        status: "served",
        expectedVersion,
      }),
    onSuccess: (updatedItem, variables) => {
      setItemErrors((errors) => {
        const next = { ...errors };
        delete next[variables.itemId];
        return next;
      });
      queryClient.setQueryData<Order[]>(ordersQueryKey, (orders) =>
        orders?.map((order) =>
          order.id === updatedItem.orderId
            ? {
                ...order,
                items: order.items.map((item) =>
                  item.id === updatedItem.id ? updatedItem : item,
                ),
              }
            : order,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ordersQueryKey });
    },
    onError: (error, variables) => {
      setItemErrors((errors) => ({
        ...errors,
        [variables.itemId]:
          error instanceof Error
            ? error.message
            : "No se pudo registrar el plato como vendido.",
      }));
      void queryClient.invalidateQueries({ queryKey: ordersQueryKey });
    },
  });
  const changeOrderTotal = useMutation({
    mutationFn: ({
      orderId,
      total,
      expectedVersion,
    }: {
      orderId: string;
      total: string;
      expectedVersion: number;
    }) =>
      updateOrderTotal(token, orderId, {
        total,
        expectedVersion,
      }),
    onSuccess: (updatedOrder) => {
      setTotalErrors((errors) => {
        const next = { ...errors };
        delete next[updatedOrder.id];
        return next;
      });
      setTotalDrafts((drafts) => {
        const next = { ...drafts };
        delete next[updatedOrder.id];
        return next;
      });
      queryClient.setQueryData<Order[]>(ordersQueryKey, (orders) =>
        orders?.map((order) =>
          order.id === updatedOrder.id ? updatedOrder : order,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: ordersQueryKey });
    },
    onError: (error, variables) => {
      setTotalErrors((errors) => ({
        ...errors,
        [variables.orderId]:
          error instanceof Error
            ? error.message
            : "No se pudo actualizar el total del pedido.",
      }));
      void queryClient.invalidateQueries({ queryKey: ordersQueryKey });
    },
  });

  const orders = ordersQuery.data ?? [];
  const tableNames = useMemo(
    () =>
      new Map((tablesQuery.data ?? []).map((table) => [table.id, table.code])),
    [tablesQuery.data],
  );
  const todayKey = new Date().toDateString();
  const {
    pendingTables,
    pendingOrderCount,
    soldToday,
    soldHistory,
    totalSalesCents,
    totalPlates,
  } = useMemo(() => {
    const pendingByTable = new Map<string, PendingTable>();
    const soldByOrder = new Map<string, SoldOrderSummary>();
    const sold: { order: Order; item: OrderItem }[] = [];
    let plates = 0;

    for (const order of orders) {
      const tableKey = order.tableId ?? "no-table";
      const tableName = order.tableId
        ? (tableNames.get(order.tableId) ?? `Mesa ${order.tableId.slice(0, 4)}`)
        : "Sin mesa";
      const pendingItems = order.items.filter(
        (item) => item.status === "pending",
      );
      if (pendingItems.length > 0) {
        const table = pendingByTable.get(tableKey) ?? {
          tableId: order.tableId,
          tableName,
          orders: [],
          itemCount: 0,
        };
        table.orders.push({ order, items: pendingItems });
        table.itemCount += pendingItems.length;
        pendingByTable.set(tableKey, table);
      }

      for (const item of order.items) {
        if (
          item.status !== "served" ||
          new Date(item.updatedAt).toDateString() !== todayKey
        ) {
          continue;
        }

        sold.push({ order, item });
        const itemQuantity = Number(item.quantity);
        const lineSubtotalCents = Math.round(
          Number(item.unitPriceSnapshot) * 100 * itemQuantity,
        );
        plates += itemQuantity;
        const orderSummary = soldByOrder.get(order.id) ?? {
          order,
          tableName,
          items: [],
          quantity: 0,
          subtotalCents: 0,
          discountCents: 0,
        };
        orderSummary.items.push(item);
        orderSummary.quantity += itemQuantity;
        orderSummary.subtotalCents += lineSubtotalCents;
        soldByOrder.set(order.id, orderSummary);
      }
    }

    const pendingTableGroups = [...pendingByTable.values()].sort(
      (left, right) =>
        left.tableName.localeCompare(right.tableName, "es", { numeric: true }),
    );
    const soldOrderGroups = [...soldByOrder.values()]
      .map((summary) => {
        const baseCents = Math.round(Number(summary.order.subtotal) * 100);
        const finalCents = Math.round(
          Number(summary.order.totalOverride ?? summary.order.subtotal) * 100,
        );
        const grossSoldCents = summary.subtotalCents;
        summary.subtotalCents =
          baseCents > 0
            ? Math.round((grossSoldCents * finalCents) / baseCents)
            : grossSoldCents;
        summary.discountCents = grossSoldCents - summary.subtotalCents;
        return summary;
      })
      .sort((left, right) =>
        right.order.createdAt.localeCompare(left.order.createdAt),
      );
    const salesCents = soldOrderGroups.reduce(
      (total, order) => total + order.subtotalCents,
      0,
    );

    return {
      pendingTables: pendingTableGroups,
      pendingOrderCount: pendingTableGroups.reduce(
        (count, table) => count + table.orders.length,
        0,
      ),
      soldToday: sold,
      soldHistory: soldOrderGroups,
      totalSalesCents: salesCents,
      totalPlates: plates,
    };
  }, [orders, tableNames, todayKey]);

  const pendingOrderIds = new Set(
    pendingTables.flatMap((table) => table.orders.map(({ order }) => order.id)),
  );
  const activeOrderCount = pendingOrderCount;
  const soldOrderCount = new Set(soldToday.map(({ order }) => order.id)).size;

  const closeSession = () => {
    signOut();
    queryClient.clear();
  };
  const renderTotalEditor = (order: Order) => (
    <OrderTotalEditor
      draft={totalDrafts[order.id]}
      error={totalErrors[order.id]}
      isSaving={
        changeOrderTotal.isPending &&
        changeOrderTotal.variables?.orderId === order.id
      }
      onApply={(total) =>
        changeOrderTotal.mutate({
          orderId: order.id,
          total,
          expectedVersion: order.version,
        })
      }
      onDraftChange={(value) => {
        setTotalDrafts((drafts) => ({ ...drafts, [order.id]: value }));
        setTotalErrors((errors) => {
          const next = { ...errors };
          delete next[order.id];
          return next;
        });
      }}
      onError={(message) =>
        setTotalErrors((errors) => ({ ...errors, [order.id]: message }))
      }
      order={order}
    />
  );

  return (
    <View style={styles.screen}>
      <Image
        accessible={false}
        pointerEvents="none"
        resizeMode="cover"
        source={menuBackground}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.backgroundOverlay} />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <DashboardEntrance style={styles.header}>
            <View style={styles.brandLeaves}>
              <View style={[styles.leaf, styles.leftLeaf]} />
              <View style={[styles.leaf, styles.rightLeaf]} />
            </View>
            <Text style={styles.brandName}>
              Hoja<Text style={styles.brandAccent}>Verde</Text>
            </Text>
            <View style={styles.restaurantLabel}>
              <View style={styles.brandRule} />
              <Text style={styles.restaurantText}>RESTAURANTE</Text>
              <View style={styles.brandRule} />
            </View>
            <Text style={styles.pageTitle}>Panel administrativo</Text>
            <Text style={styles.pageSubtitle}>Gestión del restaurante</Text>
            <Text style={styles.welcomeText}>
              Hola, {session?.user.displayName}
            </Text>
          </DashboardEntrance>

          {ordersQuery.isLoading ? (
            <DashboardMessage title="Cargando panel">
              Consultando pedidos y ventas del restaurante.
            </DashboardMessage>
          ) : ordersQuery.isError ? (
            <DashboardMessage
              onRetry={() => void ordersQuery.refetch()}
              title="No se pudieron cargar los pedidos"
            >
              {ordersQuery.error instanceof Error
                ? ordersQuery.error.message
                : "Revisa la conexión e inténtalo de nuevo."}
            </DashboardMessage>
          ) : (
            <>
              <DashboardEntrance style={styles.lightPanel}>
                <View style={styles.panelHeading}>
                  <View style={styles.panelIcon}>
                    <Text style={styles.panelIconText}>⌂</Text>
                  </View>
                  <Text style={styles.panelTitle}>Platos pendientes</Text>
                  <Text style={styles.countPill}>
                    {activeOrderCount}{" "}
                    {activeOrderCount === 1
                      ? "orden activa"
                      : "órdenes activas"}
                  </Text>
                </View>
                {pendingTables.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No hay pedidos pendientes.
                  </Text>
                ) : (
                  <View style={styles.pendingList}>
                    {pendingTables.map(
                      ({ tableId, tableName, orders, itemCount }) => {
                        return (
                          <DashboardEntrance
                            key={tableId ?? "no-table"}
                            style={styles.pendingTableCard}
                          >
                            <View style={styles.pendingOrderHeading}>
                              <Text style={styles.pendingTableName}>
                                {tableName}
                              </Text>
                              <Text style={styles.pendingTableCount}>
                                {itemCount}{" "}
                                {itemCount === 1 ? "plato" : "platos"}
                              </Text>
                            </View>
                            {orders.map(({ order, items }) => (
                              <View key={order.id} style={styles.pendingOrder}>
                                <Text style={styles.pendingOrderMeta}>
                                  Pedido #{order.orderNo} ·{" "}
                                  {formatElapsed(order.createdAt)}
                                </Text>
                                {renderTotalEditor(order)}
                                {items.map((item) => {
                                  const isPending =
                                    markSold.isPending &&
                                    markSold.variables?.itemId === item.id;
                                  return (
                                    <View
                                      key={item.id}
                                      style={styles.pendingItem}
                                    >
                                      <View style={styles.pendingRow}>
                                        <View style={styles.pendingInfo}>
                                          <Text style={styles.itemName}>
                                            {item.itemNameSnapshot}
                                          </Text>
                                          <Text style={styles.itemMeta}>
                                            Cantidad{" "}
                                            {formatQuantity(
                                              Number(item.quantity),
                                            )}
                                          </Text>
                                        </View>
                                        <Pressable
                                          accessibilityLabel={`Marcar ${item.itemNameSnapshot} de ${tableName} como vendido`}
                                          accessibilityRole="button"
                                          disabled={markSold.isPending}
                                          onPress={() =>
                                            markSold.mutate({
                                              orderId: order.id,
                                              itemId: item.id,
                                              expectedVersion: item.version,
                                            })
                                          }
                                          style={({ pressed }) => [
                                            styles.pendingButton,
                                            isPending &&
                                              styles.pendingButtonBusy,
                                            pressed && styles.buttonPressed,
                                          ]}
                                        >
                                          <Text
                                            style={styles.pendingButtonText}
                                          >
                                            {isPending
                                              ? "GUARDANDO…"
                                              : "PENDIENTE"}
                                          </Text>
                                        </Pressable>
                                      </View>
                                      {item.specialInstructions ? (
                                        <Text
                                          style={styles.specialInstructions}
                                        >
                                          Petición: {item.specialInstructions}
                                        </Text>
                                      ) : null}
                                      {itemErrors[item.id] ? (
                                        <Text
                                          accessibilityRole="alert"
                                          style={styles.rowError}
                                        >
                                          {itemErrors[item.id]}
                                        </Text>
                                      ) : null}
                                    </View>
                                  );
                                })}
                              </View>
                            ))}
                          </DashboardEntrance>
                        );
                      },
                    )}
                  </View>
                )}
              </DashboardEntrance>

              <DashboardEntrance style={styles.lightPanel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: historyExpanded }}
                  onPress={() => setHistoryExpanded((expanded) => !expanded)}
                  style={({ pressed }) => [
                    styles.historyToggle,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <View style={styles.panelIcon}>
                    <Text style={styles.panelIconText}>▥</Text>
                  </View>
                  <View style={styles.salesHeading}>
                    <Text style={styles.panelTitle}>
                      Historial de platos vendidos
                    </Text>
                    <Text style={styles.panelSubtitle}>
                      {soldHistory.length}{" "}
                      {soldHistory.length === 1 ? "pedido" : "pedidos"} ·{" "}
                      {historyExpanded ? "Ocultar" : "Ver historial"}
                    </Text>
                  </View>
                  <Text style={styles.historyChevron}>
                    {historyExpanded ? "⌃" : "⌄"}
                  </Text>
                </Pressable>
                {historyExpanded ? (
                  soldHistory.length === 0 ? (
                    <Text style={styles.emptyText}>
                      Aún no se han marcado platos como vendidos hoy.
                    </Text>
                  ) : (
                    <View style={styles.soldOrders}>
                      {soldHistory.map((soldOrder) => (
                        <View
                          key={soldOrder.order.id}
                          style={styles.soldOrderCard}
                        >
                          <View style={styles.soldOrderHeading}>
                            <Text style={styles.soldTableName}>
                              {soldOrder.tableName}
                            </Text>
                            <Text style={styles.soldOrderCount}>
                              {formatQuantity(soldOrder.quantity)} vendidos
                            </Text>
                          </View>
                          <Text style={styles.soldOrderMeta}>
                            Pedido #{soldOrder.order.orderNo} ·{" "}
                            {formatOrderTime(soldOrder.order.createdAt)}
                          </Text>
                          {!pendingOrderIds.has(soldOrder.order.id)
                            ? renderTotalEditor(soldOrder.order)
                            : null}
                          {soldOrder.items.map((item) => (
                            <View key={item.id} style={styles.soldItem}>
                              <View style={styles.soldItemInfo}>
                                <Text style={styles.soldItemName}>
                                  {item.itemNameSnapshot}
                                </Text>
                                <Text style={styles.itemMeta}>
                                  Cantidad{" "}
                                  {formatQuantity(Number(item.quantity))}
                                </Text>
                                {item.specialInstructions ? (
                                  <Text style={styles.soldItemInstructions}>
                                    Petición: {item.specialInstructions}
                                  </Text>
                                ) : null}
                              </View>
                              <Text style={styles.soldItemSubtotal}>
                                {formatCOP(
                                  Math.round(
                                    Number(item.unitPriceSnapshot) *
                                      100 *
                                      Number(item.quantity),
                                  ),
                                )}
                              </Text>
                            </View>
                          ))}
                          <View style={styles.soldOrderTotal}>
                            <Text style={styles.soldOrderTotalLabel}>
                              {soldOrder.discountCents > 0
                                ? "Total con descuento"
                                : "Total vendido"}
                            </Text>
                            <Text style={styles.soldOrderTotalAmount}>
                              {formatCOP(soldOrder.subtotalCents)}
                            </Text>
                          </View>
                          {soldOrder.discountCents > 0 ? (
                            <Text style={styles.discountCaption}>
                              Descuento aplicado:{" "}
                              {formatCOP(soldOrder.discountCents)}
                            </Text>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  )
                ) : null}
              </DashboardEntrance>

              <DashboardEntrance style={styles.darkPanel}>
                <Text style={styles.panelTitleLight}>Venta del día</Text>
                <View style={styles.dailySales}>
                  <View style={styles.totalSales}>
                    <Text style={styles.totalLabel}>Venta total de hoy</Text>
                    <Text style={styles.totalAmount}>
                      {formatCOP(totalSalesCents)}
                    </Text>
                  </View>
                  <View style={styles.dailyStats}>
                    <StatCard label="Total de órdenes" value={soldOrderCount} />
                    <StatCard
                      label="Total de platos vendidos"
                      value={formatQuantity(totalPlates)}
                    />
                  </View>
                </View>
              </DashboardEntrance>
            </>
          )}

          {tablesQuery.isError ? (
            <Text accessibilityRole="alert" style={styles.tableWarning}>
              No se pudieron cargar las mesas. Se muestran identificadores
              parciales.
            </Text>
          ) : null}

          <View style={styles.managementPanel}>
            <Text style={styles.managementTitle}>Gestión</Text>
            <View style={styles.managementLinks}>
              {dashboardRoutes.map(({ href, label }) => (
                <Pressable
                  accessibilityRole="button"
                  key={href}
                  onPress={() => router.push(href)}
                  style={({ pressed }) => [
                    styles.managementButton,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text style={styles.managementButtonText}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={closeSession}
              style={({ pressed }) => [
                styles.logoutButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={styles.logoutText}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function DashboardMessage({
  children,
  onRetry,
  title,
}: PropsWithChildren<{ onRetry?: () => void; title: string }>) {
  return (
    <View style={styles.messageCard}>
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{children}</Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Intentar de nuevo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function OrderTotalEditor({
  draft,
  error,
  isSaving,
  onApply,
  onDraftChange,
  onError,
  order,
}: {
  draft: string | undefined;
  error: string | undefined;
  isSaving: boolean;
  onApply: (total: string) => void;
  onDraftChange: (value: string) => void;
  onError: (message: string) => void;
  order: Order;
}) {
  const currentTotal = order.totalOverride ?? order.subtotal;
  const value = draft ?? moneyToDraft(currentTotal);

  return (
    <View style={styles.priceAdjustment}>
      <View style={styles.priceSummary}>
        <Text style={styles.priceSummaryLabel}>Total original</Text>
        <Text style={styles.priceSummaryValue}>
          {formatCOP(Math.round(Number(order.subtotal) * 100))}
        </Text>
      </View>
      <View style={styles.priceEntryRow}>
        <TextInput
          accessibilityLabel={`Nuevo total para el pedido ${order.orderNo}`}
          keyboardType="decimal-pad"
          onChangeText={(text) => onDraftChange(normalizeTotalDraft(text))}
          placeholder="Nuevo total (COP)"
          placeholderTextColor="#667367"
          value={value}
          style={styles.totalInput}
        />
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => {
            const total = parseMoneyDraft(value);
            if (!total) {
              onError("Introduce un total válido en pesos.");
              return;
            }
            if (Number(total) > Number(order.subtotal)) {
              onError("El nuevo total no puede superar el total original.");
              return;
            }
            onApply(total);
          }}
          style={({ pressed }) => [
            styles.adjustPriceButton,
            isSaving && styles.disabledButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.adjustPriceText}>
            {isSaving ? "GUARDANDO…" : "APLICAR"}
          </Text>
        </Pressable>
      </View>
      {order.totalOverride ? (
        <Text style={styles.discountCaption}>
          Total con descuento:{" "}
          {formatCOP(Math.round(Number(order.totalOverride) * 100))}
        </Text>
      ) : (
        <Text style={styles.priceHelp}>
          Puedes reducir el total; escribe el total original para quitar el
          descuento.
        </Text>
      )}
      {error ? (
        <Text accessibilityRole="alert" style={styles.rowError}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function DashboardEntrance({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 360,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 360,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function formatCOP(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString("es-CO")} COP`;
}

function moneyToDraft(value: string) {
  return value.endsWith(".00") ? value.slice(0, -3) : value;
}

function normalizeTotalDraft(value: string) {
  const normalized = value.replace(/[^\d.,]/g, "").replace(",", ".");
  const [whole = "", ...fractionParts] = normalized.split(".");
  const fraction = fractionParts.join("").slice(0, 2);
  return fractionParts.length > 0 ? `${whole}.${fraction}` : whole;
}

function parseMoneyDraft(value: string): string | null {
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) return null;
  return Number(value).toFixed(2);
}

function formatQuantity(quantity: number) {
  return quantity.toLocaleString("es-CO", { maximumFractionDigits: 3 });
}

function formatElapsed(timestamp: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(timestamp).getTime()) / 60_000),
  );
  return minutes < 1 ? "hace un momento" : `hace ${minutes} min`;
}

function formatOrderTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.forest,
    flex: 1,
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(5, 20, 12, 0.62)",
  },
  safeArea: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  header: {
    alignItems: "center",
    paddingBottom: spacing.sm,
    paddingTop: spacing.md,
  },
  brandLeaves: {
    alignItems: "flex-end",
    flexDirection: "row",
    height: 40,
    justifyContent: "center",
    width: 68,
  },
  leaf: {
    backgroundColor: colors.forestAccent,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderTopLeftRadius: 16,
    height: 28,
    position: "absolute",
    width: 18,
  },
  leftLeaf: {
    left: 18,
    top: 8,
    transform: [{ rotate: "-38deg" }],
  },
  rightLeaf: {
    left: 36,
    top: 0,
    transform: [{ rotate: "32deg" }],
  },
  brandName: {
    color: colors.forestText,
    fontFamily: "serif",
    fontSize: 32,
    fontWeight: "700",
    lineHeight: 38,
  },
  brandAccent: {
    color: colors.forestAccent,
  },
  restaurantLabel: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: 1,
  },
  brandRule: {
    backgroundColor: colors.forestText,
    height: 1,
    width: 20,
  },
  restaurantText: {
    color: colors.forestText,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 4,
  },
  pageTitle: {
    color: colors.forestText,
    fontFamily: "serif",
    fontSize: 29,
    fontWeight: "700",
    marginTop: spacing.md,
    textAlign: "center",
  },
  pageSubtitle: {
    color: colors.forestMuted,
    fontSize: 15,
    marginTop: 2,
  },
  welcomeText: {
    color: colors.forestAccent,
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.sm,
  },
  lightPanel: {
    backgroundColor: "rgba(246, 245, 220, 0.96)",
    borderColor: "rgba(228, 233, 197, 0.8)",
    borderRadius: 22,
    borderWidth: 1,
    padding: spacing.md,
  },
  panelHeading: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  panelIcon: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 14,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  panelIconText: {
    color: colors.forestText,
    fontSize: 23,
    fontWeight: "700",
  },
  panelTitle: {
    color: "#20351B",
    flex: 1,
    fontFamily: "serif",
    fontSize: 20,
    fontWeight: "700",
  },
  countPill: {
    backgroundColor: "#D8E995",
    borderRadius: 18,
    color: "#283A18",
    fontSize: 11,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  pendingList: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  pendingTableCard: {
    backgroundColor: "rgba(255, 255, 255, 0.58)",
    borderColor: "rgba(68, 87, 45, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pendingOrder: {
    borderTopColor: "rgba(68, 87, 45, 0.3)",
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  pendingOrderHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: spacing.xs,
  },
  pendingTableName: {
    color: "#283A18",
    fontSize: 18,
    fontWeight: "800",
  },
  pendingTableCount: {
    backgroundColor: "#D8E995",
    borderRadius: 14,
    color: "#283A18",
    fontSize: 11,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  pendingOrderMeta: {
    color: "#52604D",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  priceAdjustment: {
    backgroundColor: "rgba(228, 236, 208, 0.8)",
    borderColor: "rgba(68, 87, 45, 0.24)",
    borderRadius: 13,
    borderWidth: 1,
    gap: spacing.xs,
    marginBottom: spacing.sm,
    padding: spacing.sm,
  },
  priceSummary: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  priceSummaryLabel: {
    color: "#52604D",
    fontSize: 11,
    fontWeight: "700",
  },
  priceSummaryValue: {
    color: "#283A18",
    fontSize: 12,
    fontWeight: "800",
  },
  priceHelp: {
    color: "#52604D",
    fontSize: 10,
  },
  priceEntryRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  totalInput: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(68, 87, 45, 0.32)",
    borderRadius: 10,
    borderWidth: 1,
    color: "#172A1A",
    flex: 1,
    fontSize: 13,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
  },
  adjustPriceButton: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 10,
    justifyContent: "center",
    minHeight: 40,
    minWidth: 86,
    paddingHorizontal: spacing.sm,
  },
  adjustPriceText: {
    color: colors.forestText,
    fontSize: 10,
    fontWeight: "800",
  },
  disabledButton: { opacity: 0.6 },
  discountCaption: {
    color: "#355322",
    fontSize: 11,
    fontWeight: "700",
  },
  pendingItem: {
    borderTopColor: "rgba(68, 87, 45, 0.2)",
    borderTopWidth: 1,
  },
  pendingRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 72,
    paddingVertical: spacing.sm,
  },
  pendingInfo: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    color: "#172A1A",
    fontSize: 15,
    fontWeight: "700",
  },
  itemMeta: {
    color: "#485542",
    fontSize: 11,
  },
  specialInstructions: {
    backgroundColor: "rgba(244, 212, 123, 0.36)",
    borderRadius: 9,
    color: "#493D1D",
    fontSize: 12,
    lineHeight: 18,
    marginBottom: spacing.sm,
    padding: spacing.sm,
  },
  pendingButton: {
    alignItems: "center",
    backgroundColor: "#F4D47B",
    borderRadius: 18,
    justifyContent: "center",
    minHeight: 38,
    minWidth: 95,
    paddingHorizontal: spacing.sm,
  },
  pendingButtonBusy: {
    opacity: 0.65,
  },
  pendingButtonText: {
    color: "#3C3218",
    fontSize: 10,
    fontWeight: "800",
  },
  rowError: {
    color: "#8C2525",
    fontSize: 11,
    paddingBottom: spacing.sm,
  },
  salesHeading: {
    flex: 1,
  },
  panelSubtitle: {
    color: "#50604A",
    fontSize: 12,
    marginTop: 1,
  },
  emptyText: {
    color: "#52604D",
    fontSize: 13,
    lineHeight: 19,
    paddingVertical: spacing.md,
  },
  historyToggle: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 54,
  },
  historyChevron: {
    color: "#283A18",
    fontSize: 24,
    fontWeight: "700",
    paddingHorizontal: spacing.xs,
  },
  soldOrders: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  soldOrderCard: {
    backgroundColor: "rgba(255, 255, 255, 0.58)",
    borderColor: "rgba(68, 87, 45, 0.26)",
    borderRadius: 16,
    borderWidth: 1,
    padding: spacing.md,
  },
  soldOrderHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: spacing.sm,
  },
  soldTableName: {
    color: "#283A18",
    fontSize: 17,
    fontWeight: "800",
  },
  soldOrderCount: {
    color: "#50604A",
    fontSize: 11,
    fontWeight: "700",
  },
  soldOrderMeta: {
    color: "#50604A",
    fontSize: 11,
    fontWeight: "700",
    paddingBottom: spacing.xs,
  },
  soldItem: {
    alignItems: "center",
    borderTopColor: "rgba(68, 87, 45, 0.2)",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
  },
  soldItemInfo: {
    flex: 1,
    gap: 3,
  },
  soldItemName: {
    color: "#243322",
    fontSize: 12,
    fontWeight: "800",
  },
  soldItemInstructions: {
    backgroundColor: "rgba(244, 212, 123, 0.36)",
    borderRadius: 8,
    color: "#493D1D",
    fontSize: 11,
    lineHeight: 16,
    marginTop: spacing.xs,
    padding: spacing.xs,
  },
  soldItemSubtotal: {
    color: "#34482B",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "right",
  },
  soldOrderTotal: {
    alignItems: "center",
    borderTopColor: "rgba(68, 87, 45, 0.3)",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
  },
  soldOrderTotalLabel: {
    color: "#34482B",
    fontSize: 12,
    fontWeight: "700",
  },
  soldOrderTotalAmount: {
    color: "#283A18",
    fontSize: 13,
    fontWeight: "800",
  },
  darkPanel: {
    backgroundColor: "rgba(18, 54, 31, 0.92)",
    borderColor: "rgba(181, 211, 155, 0.55)",
    borderRadius: 22,
    borderWidth: 1,
    padding: spacing.md,
  },
  panelTitleLight: {
    color: colors.forestText,
    fontFamily: "serif",
    fontSize: 23,
    fontWeight: "700",
  },
  dailySales: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  totalSales: {
    borderBottomColor: "rgba(181, 211, 155, 0.4)",
    borderBottomWidth: 1,
    paddingBottom: spacing.md,
  },
  totalLabel: {
    color: colors.forestMuted,
    fontSize: 13,
  },
  totalAmount: {
    color: "#E5F4A8",
    fontSize: 30,
    fontWeight: "800",
    marginTop: spacing.xs,
  },
  dailyStats: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  statCard: {
    alignItems: "center",
    backgroundColor: "rgba(229, 239, 209, 0.15)",
    borderColor: "rgba(229, 239, 209, 0.28)",
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: "space-between",
    minHeight: 76,
    padding: spacing.sm,
  },
  statLabel: {
    color: colors.forestText,
    fontSize: 11,
    textAlign: "center",
  },
  statValue: {
    color: "#E5F4A8",
    fontSize: 22,
    fontWeight: "800",
  },
  tableWarning: {
    color: "#FFE5A8",
    fontSize: 12,
    textAlign: "center",
  },
  managementPanel: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  managementTitle: {
    color: colors.forestText,
    fontSize: 14,
    fontWeight: "700",
  },
  managementLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    justifyContent: "center",
  },
  managementButton: {
    backgroundColor: "rgba(18, 54, 31, 0.88)",
    borderColor: "rgba(181, 211, 155, 0.55)",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  managementButtonText: {
    color: colors.forestText,
    fontSize: 12,
    fontWeight: "700",
  },
  logoutButton: {
    padding: spacing.sm,
  },
  logoutText: {
    color: colors.forestMuted,
    fontSize: 12,
    textDecorationLine: "underline",
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  messageCard: {
    backgroundColor: "rgba(246, 245, 220, 0.96)",
    borderColor: "rgba(228, 233, 197, 0.8)",
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.lg,
  },
  messageTitle: {
    color: "#20351B",
    fontSize: 18,
    fontWeight: "700",
  },
  messageText: {
    color: "#52604D",
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  retryButton: {
    alignSelf: "flex-start",
    backgroundColor: "#D8E995",
    borderRadius: 12,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  retryText: {
    color: "#283A18",
    fontWeight: "700",
  },
});
