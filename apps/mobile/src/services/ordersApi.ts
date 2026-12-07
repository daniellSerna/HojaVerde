import {
  createOrderSchema,
  createPublicOrderSchema,
  orderItemSchema,
  orderSchema,
  transitionOrderItemSchema,
  updateOrderTotalSchema,
  type CreateOrderInput,
  type CreatePublicOrderInput,
  type Order,
  type OrderItem,
  type TransitionOrderItemInput,
  type UpdateOrderTotalInput,
} from "@hojaverde/contracts";
import { getList, patchParsed, postParsed } from "./api";

export function getOrders(token: string): Promise<Order[]> {
  return getList("/orders", orderSchema, token);
}

export function getKitchenQueue(token: string): Promise<Order[]> {
  return getList("/kitchen/queue", orderSchema, token);
}

export function createOrder(
  token: string,
  input: CreateOrderInput,
): Promise<Order> {
  const validInput = createOrderSchema.parse(input);
  return postParsed("/orders", validInput, orderSchema, token);
}

export function createPublicOrder(
  input: CreatePublicOrderInput,
): Promise<Order> {
  const validInput = createPublicOrderSchema.parse(input);
  return postParsed("/orders/public", validInput, orderSchema);
}

export function updateOrderItemStatus(
  token: string,
  orderId: string,
  itemId: string,
  input: TransitionOrderItemInput,
): Promise<OrderItem> {
  const validInput = transitionOrderItemSchema.parse(input);
  return patchParsed(
    `/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/status`,
    validInput,
    orderItemSchema,
    token,
  );
}

export function updateOrderTotal(
  token: string,
  orderId: string,
  input: UpdateOrderTotalInput,
): Promise<Order> {
  const validInput = updateOrderTotalSchema.parse(input);
  return patchParsed(
    `/orders/${encodeURIComponent(orderId)}/total`,
    validInput,
    orderSchema,
    token,
  );
}
