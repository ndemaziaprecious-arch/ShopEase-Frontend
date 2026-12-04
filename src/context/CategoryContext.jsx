
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { productsApi } from "../services/api";

const CategoryContext = createContext(null);

function getCategoryRows(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.content)) {
    return response.content;
  }

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  return [];
}

export function CategoryProvider({ children }) {
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const refreshCategories = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await productsApi.categories();

      const rows = getCategoryRows(response);

      const mappedCategories = rows.map((category) => ({
        ...category,
        id: category.id,
        name: category.name,
        description: category.description || "",
      }));

      setCategories(mappedCategories);
    } catch (err) {
      console.error(
        "Failed to load categories from ShopEase API:",
        err
      );

      setError(
        err.message ||
          "Unable to load categories. Please try again."
      );

      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  // These operations will be connected to the backend
  // when the category management endpoints are integrated.

  function addCategory() {
    console.warn(
      "Category creation is not connected to the backend yet."
    );

    return false;
  }

  function updateCategory() {
    console.warn(
      "Category updating is not connected to the backend yet."
    );

    return false;
  }

  function deleteCategory() {
    console.warn(
      "Category deletion is not connected to the backend yet."
    );

    return false;
  }

  return (
    <CategoryContext.Provider
      value={{
        categories,
        loading,
        error,
        refreshCategories,
        addCategory,
        updateCategory,
        deleteCategory,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoryContext);

  if (!context) {
    throw new Error(
      "useCategories must be used inside CategoryProvider"
    );
  }

  return context;
}
