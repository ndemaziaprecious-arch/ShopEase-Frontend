
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { productsApi } from "../services/api";

const ProductContext = createContext(null);

/* -----------------------------------------
   RESPONSE NORMALIZATION
----------------------------------------- */

function getProductRows(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.content)) {
    return response.content;
  }

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  return [];
}

function getProductImages(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.content)) {
    return response.content;
  }

  if (Array.isArray(response?.images)) {
    return response.images;
  }

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  return [];
}

/* -----------------------------------------
   IMAGE NORMALIZATION
----------------------------------------- */

function getImageUrl(image) {
  if (!image) {
    return null;
  }

  if (typeof image === "string") {
    return image;
  }

  return (
    image.imageUrl ||
    image.url ||
    image.secureUrl ||
    image.secure_url ||
    null
  );
}

function getPrimaryImage(images = []) {
  if (!Array.isArray(images) || images.length === 0) {
    return null;
  }

  const primary =
    images.find(
      (image) =>
        image.isPrimary === true ||
        image.primary === true ||
        image.is_primary === true
    ) || images[0];

  return getImageUrl(primary);
}

/* -----------------------------------------
   PRODUCT NORMALIZATION
----------------------------------------- */

function mapProduct(product, fallbackImageUrl = null) {
  const images = Array.isArray(product.images)
    ? product.images
    : [];

  const category =
    product.categoryName ||
    product.category?.name ||
    product.category ||
    "General";

  const imageUrl =
    product.primaryImageUrl ||
    product.imageUrl ||
    product.image ||
    getPrimaryImage(images) ||
    fallbackImageUrl ||
    null;

  const price = Number(
    product.priceXaf ??
    product.price ??
    0
  );

  const oldPrice = Number(
    product.compareAtPriceXaf ??
    product.oldPrice ??
    0
  );

  const stockQuantity =
    product.stockQuantity ??
    product.availableQuantity ??
    product.quantityAvailable ??
    null;

  return {
    ...product,

    id: product.id,

    name: product.name || "Unnamed product",

    category,

    categoryName: category,

    price,

    priceXaf: Number(
      product.priceXaf ??
      product.price ??
      0
    ),

    oldPrice,

    compareAtPriceXaf:
      product.compareAtPriceXaf ??
      product.oldPrice ??
      null,

    imageUrl,

    images,

    stockQuantity:
      stockQuantity === null
        ? null
        : Number(stockQuantity),

    rating: product.rating ?? null,

    badge: product.badge ?? null,

    description: product.description ?? "",
  };
}

/* -----------------------------------------
   LOAD PRODUCT IMAGES
----------------------------------------- */

async function loadProductImages(product) {
  const existingImage = mapProduct(product);

  // Use images already supplied by the backend.
  if (existingImage.imageUrl) {
    return existingImage;
  }

  // Fetch separately only when no image is available.
  try {
    const response = await productsApi.images(product.id);

    const images = getProductImages(response);

    const imageUrl = getPrimaryImage(images);

    return mapProduct(
      {
        ...product,
        images,
      },
      imageUrl
    );
  } catch (error) {
    console.warn(
      `Could not load images for product ${product.id}:`,
      error.message
    );

    return existingImage;
  }
}

/* -----------------------------------------
   PRODUCT PROVIDER
----------------------------------------- */

export function ProductProvider({ children }) {
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const requestId = useRef(0);

  const refreshProducts = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError(null);

    try {
      const response = await productsApi.list({
        page: 0,
        size: 48,
        sortBy: "createdAt",
        sortDirection: "DESC",
      });

      const rows = getProductRows(response);

      const mappedProducts = await Promise.all(
        rows.map((product) => loadProductImages(product))
      );

      // Ignore outdated requests.
      if (currentRequest !== requestId.current) {
        return;
      }

      setProducts(mappedProducts);
    } catch (err) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error(
        "Failed to load products from ShopEase API:",
        err
      );

      setError(
        err.message ||
          "Unable to load products. Please try again."
      );

      setProducts([]);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshProducts();

    return () => {
      requestId.current += 1;
    };
  }, [refreshProducts]);

  return (
    <ProductContext.Provider
      value={{
        products,
        loading,
        error,
        refreshProducts,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
}

/* -----------------------------------------
   PRODUCT HOOK
----------------------------------------- */

export function useProducts() {
  const context = useContext(ProductContext);

  if (!context) {
    throw new Error(
      "useProducts must be used inside ProductProvider"
    );
  }

  return context;
}
