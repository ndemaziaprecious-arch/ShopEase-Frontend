import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { useProducts } from "./ProductContext";

const InventoryNotificationContext = createContext(null);

const NOTIFICATIONS_KEY = "shopease_inventory_notifications";
const STOCK_STATUS_KEY = "shopease_inventory_status";

const LOW_STOCK_THRESHOLD = 5;

function getSavedData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);

    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
}

function getStockStatus(quantity) {
  if (quantity <= 0) return "out";

  if (quantity <= LOW_STOCK_THRESHOLD) return "low";

  return "normal";
}

function createNotification(product, type, previousStock) {
  const messages = {
    low: {
      title: "Low Stock Alert",
      message: `${product.name} has only ${product.stockQuantity} item(s) remaining.`,
    },

    out: {
      title: "Out of Stock",
      message: `${product.name} is completely out of stock.`,
    },

    restocked: {
      title: "Stock Replenished",
      message: `${product.name} has been replenished. Current stock: ${product.stockQuantity}.`,
    },
  };

  return {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,

    productId: product.id,
    productName: product.name,

    type,
    title: messages[type].title,
    message: messages[type].message,

    previousStock,
    currentStock: Number(product.stockQuantity) || 0,

    isRead: false,

    createdAt: new Date().toISOString(),
  };
}

export function InventoryNotificationProvider({ children }) {
  const { products } = useProducts();

  const [notifications, setNotifications] = useState(() => {
    const saved = getSavedData(NOTIFICATIONS_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  useEffect(() => {
    const previousStatuses = getSavedData(
      STOCK_STATUS_KEY,
      null
    );

    const updatedStatuses = {};
    const newNotifications = [];

    // FIX: Use for...of instead of forEach.
    // This allows us to use continue.
    for (const product of products) {
      const currentStock = Number(product.stockQuantity) || 0;

      const currentStatus = getStockStatus(currentStock);

      const previous = previousStatuses
        ? previousStatuses[product.id]
        : undefined;

      updatedStatuses[product.id] = {
        status: currentStatus,
        quantity: currentStock,
      };

      // First initialization.
      if (!previousStatuses) {
        if (currentStatus === "low") {
          newNotifications.push(
            createNotification(product, "low", currentStock)
          );
        }

        if (currentStatus === "out") {
          newNotifications.push(
            createNotification(product, "out", currentStock)
          );
        }

        continue;
      }

      // Newly added product.
      if (!previous) {
        if (currentStatus === "low") {
          newNotifications.push(
            createNotification(product, "low", currentStock)
          );
        }

        if (currentStatus === "out") {
          newNotifications.push(
            createNotification(product, "out", currentStock)
          );
        }

        continue;
      }

      // Stock status has not changed.
      if (previous.status === currentStatus) {
        continue;
      }

      // Product is now out of stock.
      if (currentStatus === "out") {
        newNotifications.push(
          createNotification(
            product,
            "out",
            previous.quantity
          )
        );
      }

      // Product has entered low-stock range.
      else if (currentStatus === "low") {
        newNotifications.push(
          createNotification(
            product,
            "low",
            previous.quantity
          )
        );
      }

      // Product has returned to normal stock.
      else if (
        previous.status === "low" ||
        previous.status === "out"
      ) {
        newNotifications.push(
          createNotification(
            product,
            "restocked",
            previous.quantity
          )
        );
      }
    }

    // Save latest stock statuses.
    localStorage.setItem(
      STOCK_STATUS_KEY,
      JSON.stringify(updatedStatuses)
    );

    // Add new notifications.
    if (newNotifications.length > 0) {
      setNotifications((previous) => [
        ...newNotifications,
        ...previous,
      ]);
    }
  }, [products]);

  // Persist notification history.
  useEffect(() => {
    localStorage.setItem(
      NOTIFICATIONS_KEY,
      JSON.stringify(notifications)
    );
  }, [notifications]);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  function markAsRead(notificationId) {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === notificationId
          ? { ...notification, isRead: true }
          : notification
      )
    );
  }

  function markAllAsRead() {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        isRead: true,
      }))
    );
  }

  function deleteNotification(notificationId) {
    setNotifications((previous) =>
      previous.filter(
        (notification) => notification.id !== notificationId
      )
    );
  }

  function clearAllNotifications() {
    setNotifications([]);
  }

  function clearResolvedNotifications() {
    setNotifications((previous) =>
      previous.filter(
        (notification) => notification.type !== "restocked"
      )
    );
  }

  const value = {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    clearResolvedNotifications,
  };

  return (
    <InventoryNotificationContext.Provider value={value}>
      {children}
    </InventoryNotificationContext.Provider>
  );
}

export function useInventoryNotifications() {
  const context = useContext(InventoryNotificationContext);

  if (!context) {
    throw new Error(
      "useInventoryNotifications must be used inside InventoryNotificationProvider"
    );
  }

  return context;
}