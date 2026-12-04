import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useProducts } from "./ProductContext";

const OrderContext = createContext(null);

const ORDER_STORAGE_KEY = "shopease_orders";

function getSavedOrders() {
  try {
    const savedOrders = localStorage.getItem(ORDER_STORAGE_KEY);

    return savedOrders ? JSON.parse(savedOrders) : [];
  } catch (error) {
    console.error("Error loading orders:", error);
    return [];
  }
}

export function OrderProvider({ children }) {
  const [orders, setOrders] = useState(getSavedOrders);

  const ordersRef = useRef(orders);

  const { restoreStock } = useProducts();

  useEffect(() => {
    ordersRef.current = orders;

    try {
      localStorage.setItem(
        ORDER_STORAGE_KEY,
        JSON.stringify(orders)
      );
    } catch (error) {
      console.error("Error saving orders:", error);
    }
  }, [orders]);

  // ADD NEW ORDER

  function addOrder(order) {
    const updatedOrders = [
      order,
      ...ordersRef.current,
    ];

    ordersRef.current = updatedOrders;
    setOrders(updatedOrders);
  }

  // GET ORDER BY NUMBER

  function getOrderByNumber(orderNumber) {
    return ordersRef.current.find(
      (order) => order.orderNumber === orderNumber
    );
  }

  // UPDATE ORDER DELIVERY STATUS

  function updateOrderStatus(orderNumber, newStatus) {
    const allowedStatuses = [
      "Pending",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return {
        success: false,
        message: "Invalid order status.",
      };
    }

    const currentOrders = ordersRef.current;

    const order = currentOrders.find(
      (item) => item.orderNumber === orderNumber
    );

    if (!order) {
      return {
        success: false,
        message: "Order not found.",
      };
    }

    // Do not restore stock twice.

    if (
      newStatus === "Cancelled" &&
      order.status === "Cancelled"
    ) {
      return {
        success: true,
        message: "This order is already cancelled.",
      };
    }

    if (
      newStatus === "Cancelled" &&
      order.stockRestored === true
    ) {
      return {
        success: false,
        message: "Stock has already been restored for this order.",
      };
    }

    // Restore stock before updating the order.

    if (newStatus === "Cancelled") {
      const orderItems =
        order.items ||
        order.orderItems ||
        order.cartItems;

      const restorationResult = restoreStock(orderItems);

      if (!restorationResult.success) {
        return restorationResult;
      }
    }

    // Update order status.

    const updatedOrders = currentOrders.map((item) =>
      item.orderNumber === orderNumber
        ? {
            ...item,
            status: newStatus,

            ...(newStatus === "Cancelled"
              ? {
                  stockRestored: true,
                  stockRestoredAt: new Date().toISOString(),
                }
              : {}),
          }
        : item
    );

    ordersRef.current = updatedOrders;
    setOrders(updatedOrders);

    return {
      success: true,
      message:
        newStatus === "Cancelled"
          ? "Order cancelled and stock restored successfully."
          : "Order status updated successfully.",
    };
  }

  // UPDATE PAYMENT STATUS

  function updatePaymentStatus(orderNumber, newStatus) {
    const allowedPaymentStatuses = [
      "Pending",
      "Paid",
      "Failed",
      "Refunded",
    ];

    if (!allowedPaymentStatuses.includes(newStatus)) {
      return {
        success: false,
        message: "Invalid payment status.",
      };
    }

    const currentOrders = ordersRef.current;

    const orderExists = currentOrders.some(
      (order) => order.orderNumber === orderNumber
    );

    if (!orderExists) {
      return {
        success: false,
        message: "Order not found.",
      };
    }

    const updatedOrders = currentOrders.map((order) =>
      order.orderNumber === orderNumber
        ? {
            ...order,
            paymentStatus: newStatus,
          }
        : order
    );

    ordersRef.current = updatedOrders;
    setOrders(updatedOrders);

    return {
      success: true,
      message: "Payment status updated successfully.",
    };
  }

  const value = {
    orders,
    addOrder,
    getOrderByNumber,
    updateOrderStatus,
    updatePaymentStatus,
  };

  return (
    <OrderContext.Provider value={value}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const context = useContext(OrderContext);

  if (!context) {
    throw new Error(
      "useOrders must be used inside OrderProvider"
    );
  }

  return context;
}