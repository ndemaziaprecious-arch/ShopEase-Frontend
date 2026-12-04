
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { useCategories } from "../../context/CategoryContext";
import { formatCurrency } from "../../utils/currency";

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryFromUrl = searchParams.get("category");

  const {
    products,
    loading: productsLoading,
    error: productsError,
    refreshProducts,
  } = useProducts();

  const {
    categories: availableCategories,
    loading: categoriesLoading,
  } = useCategories();

  const { addToCart } = useCart();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    categoryFromUrl || "All"
  );
  const [sortBy, setSortBy] = useState("default");
  const [notification, setNotification] = useState("");

  // Clear notification automatically.
  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [notification]);

  // Categories retrieved from the backend.
  const categories = useMemo(
    () => [
      "All",
      ...availableCategories.map((category) => category.name),
    ],
    [availableCategories]
  );

  // Synchronize URL category after categories finish loading.
  useEffect(() => {
    if (categoriesLoading) return;

    if (!categoryFromUrl) {
      setSelectedCategory("All");
      return;
    }

    const categoryExists = availableCategories.some(
      (category) => category.name === categoryFromUrl
    );

    if (categoryExists) {
      setSelectedCategory(categoryFromUrl);
    } else {
      setSelectedCategory("All");
      setSearchParams({});
    }
  }, [
    categoryFromUrl,
    availableCategories,
    categoriesLoading,
    setSearchParams,
  ]);

  // Handle category selection.
  function handleCategoryChange(category) {
    setSelectedCategory(category);

    if (category === "All") {
      setSearchParams({});
    } else {
      setSearchParams({ category });
    }
  }

  // Check whether the product image is a valid image URL.
  function isImageUrl(value) {
    if (!value || typeof value !== "string") {
      return false;
    }

    return (
      value.startsWith("https://") ||
      value.startsWith("http://") ||
      value.startsWith("data:image/") ||
      value.startsWith("blob:") ||
      value.startsWith("/")
    );
  }

  // Filter products.
  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const name = (product.name || "").toLowerCase();

      const category = (
        product.category || ""
      ).toLowerCase();

      const description = (
        product.description || ""
      ).toLowerCase();

      const matchesSearch =
        name.includes(search) ||
        category.includes(search) ||
        description.includes(search);

      const matchesCategory =
        selectedCategory === "All" ||
        product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    // Sort a copy, not the original context array.
    const sorted = [...filtered];

    if (sortBy === "price-low") {
      sorted.sort(
        (a, b) => Number(a.price) - Number(b.price)
      );
    } else if (sortBy === "price-high") {
      sorted.sort(
        (a, b) => Number(b.price) - Number(a.price)
      );
    } else if (sortBy === "name") {
      sorted.sort((a, b) =>
        (a.name || "").localeCompare(b.name || "")
      );
    }

    return sorted;
  }, [products, searchTerm, selectedCategory, sortBy]);

  // Add product to cart.
  async function handleAddToCart(product) {
    const hasStockInfo =
      product.stockQuantity !== null &&
      product.stockQuantity !== undefined;

    const stockQuantity = hasStockInfo
      ? Number(product.stockQuantity)
      : null;

    if (
      hasStockInfo &&
      Number.isFinite(stockQuantity) &&
      stockQuantity <= 0
    ) {
      setNotification("This product is currently out of stock.");
      return;
    }

    try {
      const result = await addToCart({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        imageUrl: product.imageUrl,
      });

      if (result?.success === false) {
        setNotification(
          result.message || "Unable to add product to cart."
        );
        return;
      }

      setNotification(
        `${product.name} added to your cart!`
      );
    } catch (error) {
      console.error("Add to cart failed:", error);

      setNotification(
        error.message || "Unable to add product to cart."
      );
    }
  }

  // Clear all filters.
  function clearFilters() {
    setSearchTerm("");
    setSelectedCategory("All");
    setSortBy("default");
    setSearchParams({});
  }

  return (
    <div className="products-page">

      {/* Notification */}
      {notification && (
        <div className="product-notification">
          <span>✓</span>
          {notification}
        </div>
      )}

      {/* Page Header */}
      <section className="products-hero">
        <div className="products-hero-content">

          <span className="hero-label">
            SHOP WITH CONFIDENCE
          </span>

          <h1>
            Discover Products
            <span> You'll Love</span>
          </h1>

          <p>
            Explore our collection of quality products,
            carefully selected to make your everyday life better.
          </p>

          <div className="hero-features">
            <span>✓ Quality Products</span>
            <span>✓ Affordable Prices</span>
            <span>✓ Reliable Shopping</span>
          </div>

        </div>

        <div className="products-hero-decoration">
          <div className="decoration-circle">
            🛍️
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="products-container">

        {/* Section Heading */}
        <div className="products-heading">

          <div>
            <span className="section-label">
              OUR COLLECTION
            </span>

            <h2>Explore Our Products</h2>

            <p>
              Find something special from our collection.
            </p>
          </div>

          <Link to="/cart" className="view-cart-button">
            🛒 View Cart
          </Link>

        </div>

        {/* Search and Sorting */}
        <div className="products-toolbar">

          <div className="search-box">
            <span>🔍</span>

            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />

            {searchTerm && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchTerm("")}
              >
                ✕
              </button>
            )}
          </div>

          <div className="sort-box">

            <label htmlFor="sortProducts">
              Sort by:
            </label>

            <select
              id="sortProducts"
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value)
              }
            >
              <option value="default">Featured</option>

              <option value="price-low">
                Price: Low to High
              </option>

              <option value="price-high">
                Price: High to Low
              </option>

              <option value="name">
                Name: A to Z
              </option>
            </select>

          </div>
        </div>

        {/* Dynamic Categories */}
        <div className="category-section">
          <div className="category-buttons">

            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  selectedCategory === category
                    ? "category-button active"
                    : "category-button"
                }
                onClick={() =>
                  handleCategoryChange(category)
                }
              >
                {category}
              </button>
            ))}

          </div>
        </div>

        {/* Results Information */}
        <div className="products-results">

          <p>
            Showing{" "}
            <strong>
              {filteredProducts.length}
            </strong>{" "}
            {filteredProducts.length === 1
              ? "product"
              : "products"}
          </p>

          {selectedCategory !== "All" && (
            <span>
              Category: {selectedCategory}
            </span>
          )}

        </div>

        {/* Product Loading */}
        {productsLoading ? (

          <div className="empty-products">
            <div className="loading-spinner"></div>

            <h3>Loading Products...</h3>

            <p>
              Please wait while we retrieve products from ShopEase.
            </p>
          </div>

        ) : productsError ? (

          /* API Error */
          <div className="empty-products">

            <div className="empty-icon">
              ⚠️
            </div>

            <h3>Unable to Load Products</h3>

            <p>{productsError}</p>

            <button
              type="button"
              onClick={refreshProducts}
            >
              Try Again
            </button>

          </div>

        ) : filteredProducts.length > 0 ? (

          /* Products Grid */
          <div className="products-grid">

            {filteredProducts.map((product) => {

              const hasStockInfo =
                product.stockQuantity !== null &&
                product.stockQuantity !== undefined;

              const stockQuantity = hasStockInfo
                ? Number(product.stockQuantity)
                : null;

              const validStock =
                hasStockInfo &&
                Number.isFinite(stockQuantity);

              const outOfStock =
                validStock && stockQuantity <= 0;

              const lowStock =
                validStock &&
                stockQuantity > 0 &&
                stockQuantity <= 5;

              const oldPrice = Number(product.oldPrice || 0);

              const price = Number(product.price || 0);

              const hasDiscount = oldPrice > price && price > 0;

              return (

                <div
                  className="product-card"
                  key={product.id}
                >

                  {/* Product Image */}
                  <div className="product-image-container">

                    {product.badge && (
                      <span
                        className={`product-badge ${String(
                          product.badge
                        ).toLowerCase()}`}
                      >
                        {product.badge}
                      </span>
                    )}

                    <div className="product-image">

                      {isImageUrl(product.imageUrl) ? (

                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              "none";
                          }}
                        />

                      ) : (

                        product.imageUrl || "📦"

                      )}

                    </div>

                    {outOfStock && (
                      <div className="out-of-stock-overlay">
                        OUT OF STOCK
                      </div>
                    )}

                  </div>

                  {/* Product Information */}
                  <div className="product-details">

                    <span className="product-category">
                      {product.category || "General"}
                    </span>

                    <h3>{product.name}</h3>

                    <p className="product-description">
                      {product.description ||
                        "Discover this product from ShopEase."}
                    </p>

                    {/* Rating */}
                    <div className="product-rating">

                      {product.rating ? (
                        <>
                          <span className="stars">
                            ★★★★★
                          </span>

                          <span>
                            {product.rating}
                          </span>
                        </>
                      ) : (
                        <span>New product</span>
                      )}

                    </div>

                    {/* Price */}
                    <div className="product-price-section">

                      <div className="product-prices">

                        <span className="current-price">
                          {formatCurrency(price)}
                        </span>

                        {hasDiscount && (
                          <span className="old-price">
                            {formatCurrency(oldPrice)}
                          </span>
                        )}

                      </div>

                      {hasDiscount && (
                        <span className="discount-label">
                          SAVE{" "}
                          {Math.round(
                            ((oldPrice - price) / oldPrice) * 100
                          )}
                          %
                        </span>
                      )}

                    </div>

                    {/* Stock Information */}
                    <div className="product-stock">

                      {outOfStock ? (

                        <span className="stock-out">
                          ● Out of stock
                        </span>

                      ) : lowStock ? (

                        <span className="stock-low">
                          ● Only {stockQuantity} left
                        </span>

                      ) : validStock ? (

                        <span className="stock-available">
                          ● In stock
                        </span>

                      ) : (

                        <span className="stock-unknown">
                          ● Availability on request
                        </span>

                      )}

                    </div>

                    {/* Product Actions */}
                    <div className="product-card-actions">

                      <Link
                        to={`/products/${product.id}`}
                        className="view-details-button"
                      >
                        View Details
                      </Link>

                      <button
                        type="button"
                        className="add-to-cart-button"
                        disabled={outOfStock}
                        onClick={() =>
                          handleAddToCart(product)
                        }
                      >
                        {outOfStock
                          ? "Unavailable"
                          : "🛒 Add to Cart"}
                      </button>

                    </div>

                  </div>

                </div>
              );
            })}

          </div>

        ) : (

          /* Empty State */
          <div className="empty-products">

            <div className="empty-icon">
              🔎
            </div>

            <h3>No Products Found</h3>

            <p>
              {products.length === 0
                ? "There are currently no active products available."
                : "We couldn't find any products matching your search."}
            </p>

            {(searchTerm || selectedCategory !== "All") && (
              <button
                type="button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}

          </div>

        )}

      </section>

      {/* Shopping Benefits */}
      <section className="shopping-benefits">

        <div className="benefit-card">
          <span>🚚</span>

          <div>
            <h4>Reliable Delivery</h4>

            <p>
              Convenient delivery to your location.
            </p>
          </div>
        </div>

        <div className="benefit-card">
          <span>🔒</span>

          <div>
            <h4>Secure Shopping</h4>

            <p>
              A simple and convenient shopping experience.
            </p>
          </div>
        </div>

        <div className="benefit-card">
          <span>💬</span>

          <div>
            <h4>Customer Support</h4>

            <p>
              We're here to help with your shopping needs.
            </p>
          </div>
        </div>

      </section>

      {/* Page Styling */}
      <style>{`

        .products-page {
          background: #f8fafc;
          min-height: 100vh;
          color: #172554;
          font-family: inherit;
        }

        /* Notification */

        .product-notification {
          position: fixed;
          top: 25px;
          right: 25px;
          z-index: 9999;
          background: #0f172a;
          color: white;
          padding: 15px 22px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          animation: slideIn 0.3s ease;
        }

        .product-notification span {
          background: #22c55e;
          width: 25px;
          height: 25px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(30px);
          }

          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        /* Loading Spinner */

        .loading-spinner {
          width: 42px;
          height: 42px;
          border: 4px solid #e2e8f0;
          border-top-color: #1d4ed8;
          border-radius: 50%;
          margin: 0 auto 20px;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* Hero */

        .products-hero {
          background: linear-gradient(
            120deg,
            #101a35,
            #1e3a8a
          );
          min-height: 330px;
          padding: 65px 8%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          overflow: hidden;
          position: relative;
        }

        .products-hero-content {
          max-width: 650px;
          position: relative;
          z-index: 2;
        }

        .hero-label,
        .section-label {
          color: #fb923c;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .products-hero h1 {
          color: white;
          font-size: clamp(35px, 5vw, 55px);
          line-height: 1.15;
          margin: 18px 0;
          font-weight: 800;
        }

        .products-hero h1 span {
          color: #fb923c;
        }

        .products-hero-content > p {
          color: #cbd5e1;
          font-size: 16px;
          line-height: 1.8;
          max-width: 550px;
        }

        .hero-features {
          display: flex;
          flex-wrap: wrap;
          gap: 22px;
          margin-top: 25px;
          color: #e2e8f0;
          font-size: 13px;
          font-weight: 600;
        }

        .products-hero-decoration {
          width: 250px;
          height: 250px;
          border-radius: 50%;
          background: rgba(255,255,255,0.08);
          display: flex;
          justify-content: center;
          align-items: center;
          margin-right: 5%;
        }

        .decoration-circle {
          width: 160px;
          height: 160px;
          background: rgba(255,255,255,0.12);
          border-radius: 50%;
          display: flex;
          justify-content: center;
          align-items: center;
          font-size: 85px;
        }

        /* Main Container */

        .products-container {
          padding: 65px 8%;
        }

        .products-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 35px;
        }

        .products-heading h2 {
          font-size: 30px;
          color: #101a35;
          margin: 10px 0;
        }

        .products-heading p {
          color: #64748b;
          font-size: 14px;
        }

        .view-cart-button {
          background: #1d4ed8;
          color: white;
          text-decoration: none;
          padding: 13px 22px;
          border-radius: 10px;
          font-weight: 700;
          font-size: 14px;
          transition: 0.3s;
          white-space: nowrap;
        }

        .view-cart-button:hover {
          background: #1e40af;
          transform: translateY(-2px);
        }

        /* Toolbar */

        .products-toolbar {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 25px;
        }

        .search-box {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 0 15px;
          display: flex;
          align-items: center;
          gap: 12px;
          width: 60%;
          min-height: 52px;
        }

        .search-box input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          color: #172554;
          background: transparent;
          min-width: 0;
        }

        .search-box button {
          border: none;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          font-size: 17px;
        }

        .sort-box {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .sort-box label {
          font-size: 13px;
          font-weight: 700;
          color: #475569;
        }

        .sort-box select {
          padding: 14px;
          border: 1px solid #e2e8f0;
          background: white;
          border-radius: 10px;
          outline: none;
          color: #172554;
          cursor: pointer;
        }

        /* Categories */

        .category-section {
          margin-bottom: 25px;
        }

        .category-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .category-button {
          padding: 11px 20px;
          border: 1px solid #e2e8f0;
          background: white;
          color: #475569;
          border-radius: 30px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.3s;
        }

        .category-button:hover {
          border-color: #1d4ed8;
          color: #1d4ed8;
        }

        .category-button.active {
          background: #1d4ed8;
          color: white;
          border-color: #1d4ed8;
        }

        /* Results */

        .products-results {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 25px;
          font-size: 13px;
          color: #64748b;
        }

        .products-results strong {
          color: #172554;
        }

        /* Products Grid */

        .products-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 24px;
        }

        .product-card {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid #e9eef5;
          transition: 0.3s ease;
          display: flex;
          flex-direction: column;
        }

        .product-card:hover {
          transform: translateY(-7px);
          box-shadow: 0 15px 35px rgba(15,23,42,0.09);
          border-color: transparent;
        }

        /* Product Image */

        .product-image-container {
          height: 205px;
          background: #f1f5f9;
          display: flex;
          justify-content: center;
          align-items: center;
          position: relative;
          overflow: hidden;
        }

        .product-image {
          font-size: 85px;
          transition: 0.3s;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .product-card:hover .product-image img {
          transform: scale(1.08);
        }

        .product-badge {
          position: absolute;
          top: 15px;
          left: 15px;
          z-index: 2;
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
          background: #1d4ed8;
          color: white;
        }

        .product-badge.sale {
          background: #f97316;
        }

        .product-badge.new {
          background: #16a34a;
        }

        .product-badge.popular {
          background: #1d4ed8;
        }

        .product-badge.featured {
          background: #7c3aed;
        }

        .out-of-stock-overlay {
          position: absolute;
          inset: 0;
          background: rgba(15,23,42,0.55);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 13px;
          letter-spacing: 1px;
        }

        /* Product Details */

        .product-details {
          padding: 20px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .product-category {
          color: #1d4ed8;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .product-details h3 {
          font-size: 17px;
          color: #172554;
          margin: 10px 0;
          font-weight: 800;
        }

        .product-description {
          font-size: 12px;
          color: #64748b;
          line-height: 1.6;
          min-height: 38px;
          margin-bottom: 12px;
        }

        /* Rating */

        .product-rating {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 12px;
          color: #64748b;
          margin-bottom: 15px;
        }

        .stars {
          color: #f59e0b;
          letter-spacing: 1px;
        }

        /* Price */

        .product-price-section {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .product-prices {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .current-price {
          color: #172554;
          font-size: 17px;
          font-weight: 800;
        }

        .old-price {
          color: #94a3b8;
          font-size: 12px;
          text-decoration: line-through;
        }

        .discount-label {
          background: #fff7ed;
          color: #ea580c;
          padding: 5px 7px;
          border-radius: 5px;
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        /* Stock */

        .product-stock {
          margin-bottom: 15px;
          font-size: 11px;
          font-weight: 700;
        }

        .stock-available {
          color: #16a34a;
        }

        .stock-low {
          color: #ea580c;
        }

        .stock-out {
          color: #dc2626;
        }

        .stock-unknown {
          color: #64748b;
        }

        /* Product Actions */

        .product-card-actions {
          margin-top: auto;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .view-details-button {
          width: 100%;
          padding: 12px;
          border: 1px solid #1d4ed8;
          border-radius: 9px;
          background: white;
          color: #1d4ed8;
          font-weight: 800;
          font-size: 13px;
          text-decoration: none;
          text-align: center;
          transition: 0.3s;
          box-sizing: border-box;
        }

        .view-details-button:hover {
          background: #eff6ff;
          color: #172554;
        }

        .add-to-cart-button {
          width: 100%;
          padding: 13px;
          border: none;
          border-radius: 9px;
          background: #1d4ed8;
          color: white;
          font-weight: 800;
          font-size: 13px;
          cursor: pointer;
          transition: 0.3s;
        }

        .add-to-cart-button:hover:not(:disabled) {
          background: #172554;
        }

        .add-to-cart-button:disabled {
          background: #cbd5e1;
          cursor: not-allowed;
          color: #64748b;
        }

        /* Empty State */

        .empty-products {
          text-align: center;
          padding: 80px 20px;
          background: white;
          border-radius: 16px;
          border: 1px solid #e2e8f0;
        }

        .empty-icon {
          font-size: 55px;
          margin-bottom: 15px;
        }

        .empty-products h3 {
          color: #172554;
          font-size: 23px;
          margin-bottom: 10px;
        }

        .empty-products p {
          color: #64748b;
          font-size: 14px;
          margin-bottom: 20px;
        }

        .empty-products button {
          background: #1d4ed8;
          color: white;
          padding: 12px 22px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 700;
        }

        /* Benefits */

        .shopping-benefits {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          padding: 20px 8% 70px;
        }

        .benefit-card {
          background: white;
          border: 1px solid #e2e8f0;
          padding: 22px;
          border-radius: 13px;
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .benefit-card > span {
          font-size: 30px;
        }

        .benefit-card h4 {
          font-size: 14px;
          color: #172554;
          margin-bottom: 6px;
        }

        .benefit-card p {
          color: #64748b;
          font-size: 11px;
          line-height: 1.5;
        }

        /* Responsive Design */

        @media (max-width: 1100px) {
          .products-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 800px) {
          .products-hero {
            padding: 50px 6%;
          }

          .products-hero-decoration {
            display: none;
          }

          .products-container {
            padding: 45px 6%;
          }

          .products-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .shopping-benefits {
            padding: 20px 6% 50px;
          }
        }

        @media (max-width: 600px) {
          .products-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .products-heading h2 {
            font-size: 25px;
          }

          .products-toolbar {
            flex-direction: column;
          }

          .search-box {
            width: 100%;
            box-sizing: border-box;
          }

          .sort-box {
            justify-content: space-between;
          }

          .sort-box select {
            flex: 1;
          }

          .products-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }

          .product-image-container {
            height: 145px;
          }

          .product-image {
            font-size: 60px;
          }

          .product-details {
            padding: 13px;
          }

          .product-details h3 {
            font-size: 14px;
          }

          .product-description {
            font-size: 11px;
          }

          .current-price {
            font-size: 14px;
          }

          .old-price {
            font-size: 10px;
          }

          .discount-label {
            font-size: 8px;
          }

          .shopping-benefits {
            grid-template-columns: 1fr;
          }

          .hero-features {
            gap: 12px;
            flex-direction: column;
          }

          .products-results {
            gap: 10px;
          }

          .product-notification {
            left: 15px;
            right: 15px;
            top: 15px;
            font-size: 12px;
          }
        }

        @media (max-width: 350px) {
          .products-grid {
            grid-template-columns: 1fr;
          }
        }

      `}</style>

    </div>
  );
}

export default ProductsPage;
