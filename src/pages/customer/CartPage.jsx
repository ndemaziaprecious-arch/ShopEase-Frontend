import { Link } from "react-router-dom";

import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { formatCurrency } from "../../utils/currency";

function CartPage() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    subtotal,
    totalItems,
  } = useCart();

  const { products } = useProducts();

  // Shipping policy
  const FREE_SHIPPING_THRESHOLD = 100000;
  const SHIPPING_FEE = 2500;

  const shipping =
    subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0
      ? 0
      : SHIPPING_FEE;

  const total = subtotal + shipping;

  // Find the latest product information
  function getProduct(productId) {
    return products.find(
      (product) =>
        String(product.id) === String(productId)
    );
  }

  // Check whether each cart item has sufficient stock
  function getStockInformation(item) {
    const product = getProduct(item.productId);

    if (!product) {
      return {
        available: true,
        stock: Number.POSITIVE_INFINITY,
        message: "Availability will be verified securely at checkout.",
      };
    }

    // The public product response intentionally omits inventory quantities.
    // The backend revalidates availability atomically during checkout.
    if (product.stockQuantity === null || product.stockQuantity === undefined || product.stockQuantity === "") {
      return {
        available: true,
        stock: Number.POSITIVE_INFINITY,
        message: "Stock will be checked securely at checkout.",
      };
    }

    const stock = Number(product.stockQuantity);

    if (!Number.isInteger(stock) || stock < 0) {
      return {
        available: false,
        stock: 0,
        message: "Stock information is unavailable.",
      };
    }

    if (stock === 0) {
      return {
        available: false,
        stock: 0,
        message: "Out of stock.",
      };
    }

    if (Number(item.quantity) > stock) {
      return {
        available: false,
        stock,
        message: `Only ${stock} ${
          stock === 1 ? "unit is" : "units are"
        } currently available. Reduce your quantity.`,
      };
    }

    return {
      available: true,
      stock,
      message: `${stock} ${
        stock === 1 ? "unit" : "units"
      } available`,
    };
  }

  // Check the entire cart
  const stockErrors = cartItems.filter((item) => {
    return !getStockInformation(item).available;
  });

  const hasStockErrors = stockErrors.length > 0;

  // Increase quantity
  function handleIncrease(item) {
    const stockInfo = getStockInformation(item);

    if (!stockInfo.available) {
      return;
    }

    if (Number(item.quantity) >= stockInfo.stock) {
      return;
    }

    updateQuantity(
      item.productId,
      Number(item.quantity) + 1
    );
  }

  // Decrease quantity
  function handleDecrease(item) {
    if (Number(item.quantity) <= 1) {
      return;
    }

    updateQuantity(
      item.productId,
      Number(item.quantity) - 1
    );
  }

  return (
    <>
      <div className="cart-page">

        {/* CART HERO */}
        <section className="cart-hero">
          <div>
            <span className="cart-eyebrow">
              YOUR SHOPPING EXPERIENCE
            </span>

            <h1>Shopping Cart</h1>

            <p>
              Review your selected products before proceeding
              to checkout.
            </p>
          </div>

          <div className="cart-hero-icon">🛒</div>
        </section>

        {/* CART CONTENT */}
        <main className="cart-content">

          <div className="cart-heading">
            <div>
              <span className="section-label">
                YOUR SELECTION
              </span>

              <h2>My Shopping Cart</h2>

              <p>
                {totalItems}{" "}
                {totalItems === 1 ? "item" : "items"} in your cart
              </p>
            </div>

            <Link
              to="/products"
              className="continue-shopping"
            >
              ← Continue Shopping
            </Link>
          </div>

          {cartItems.length === 0 ? (

            /* EMPTY CART */
            <div className="empty-cart">

              <div className="empty-cart-icon">🛒</div>

              <h2>Your cart is looking a little empty!</h2>

              <p>
                You haven't added any products yet.
                Explore our collection and find something you love.
              </p>

              <Link
                to="/products"
                className="shop-now-button"
              >
                Explore Products →
              </Link>

            </div>

          ) : (

            <div className="cart-layout">

              {/* CART ITEMS */}
              <section className="cart-items-section">

                <div className="cart-items-header">
                  <h3>Cart Items</h3>
                  <span>{totalItems} items</span>
                </div>

                {/* GENERAL STOCK WARNING */}
                {hasStockErrors && (
                  <div className="cart-stock-warning">
                    <strong>⚠️ Stock availability warning</strong>

                    <p>
                      Some products in your cart have
                      insufficient stock. Update their
                      quantities before proceeding to checkout.
                    </p>
                  </div>
                )}

                {cartItems.map((item) => {
                  const stockInfo = getStockInformation(item);

                  const canIncrease =
                    stockInfo.available &&
                    Number(item.quantity) < stockInfo.stock;

                  return (
                    <div
                      className="cart-item"
                      key={item.productId}
                    >

                      <div className="cart-product-image">
                        {typeof item.imageUrl === "string" && /^(https?:\/\/|data:image\/|blob:|\/)/i.test(item.imageUrl)
                          ? <img src={item.imageUrl} alt={item.productName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                          : (item.imageUrl || "📦")}
                      </div>

                      <div className="cart-product-details">

                        <span className="cart-product-label">
                          SELECTED PRODUCT
                        </span>

                        <h3>{item.productName}</h3>

                        <p
                          className={
                            stockInfo.available
                              ? "stock-available"
                              : "stock-unavailable"
                          }
                        >
                          {stockInfo.message}
                        </p>

                        {!stockInfo.available && (
                          <span className="stock-action-message">
                            Please adjust the quantity or remove
                            this product.
                          </span>
                        )}

                        <button
                          className="remove-button"
                          onClick={() =>
                            removeFromCart(item.productId)
                          }
                        >
                          🗑 Remove
                        </button>

                      </div>

                      <div className="cart-price">
                        <span>Price</span>

                        <strong>
                          {formatCurrency(item.unitPrice)}
                        </strong>
                      </div>

                      <div className="quantity-section">

                        <span>Quantity</span>

                        <div className="quantity-control">

                          <button
                            onClick={() => handleDecrease(item)}
                            disabled={Number(item.quantity) <= 1}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() => handleIncrease(item)}
                            disabled={!canIncrease}
                            aria-label="Increase quantity"
                            title={
                              canIncrease
                                ? "Increase quantity"
                                : "Maximum available stock reached"
                            }
                          >
                            +
                          </button>

                        </div>

                        {stockInfo.available && Number.isFinite(stockInfo.stock) && (
                          <small className="quantity-limit">
                            Maximum: {stockInfo.stock}
                          </small>
                        )}

                      </div>

                      <div className="cart-line-total">
                        <span>Subtotal</span>

                        <strong>
                          {formatCurrency(
                            item.unitPrice * item.quantity
                          )}
                        </strong>
                      </div>

                    </div>
                  );
                })}

                <div className="cart-bottom-actions">
                  <Link to="/products">
                    ← Add More Products
                  </Link>
                </div>

              </section>

              {/* ORDER SUMMARY */}
              <aside className="order-summary">

                <div className="summary-header">
                  <h3>Order Summary</h3>
                  <span>🧾</span>
                </div>

                <div className="summary-row">
                  <span>Products ({totalItems})</span>

                  <strong>
                    {formatCurrency(subtotal)}
                  </strong>
                </div>

                <div className="summary-row">
                  <span>Shipping</span>

                  <strong>
                    {shipping === 0
                      ? "FREE"
                      : formatCurrency(shipping)}
                  </strong>
                </div>

                <div className="shipping-message">

                  {subtotal >= FREE_SHIPPING_THRESHOLD
                    ? "🎉 You've qualified for free shipping!"
                    : `Add ${formatCurrency(
                        FREE_SHIPPING_THRESHOLD - subtotal
                      )} more for free shipping.`}

                </div>

                <div className="summary-divider"></div>

                <div className="summary-total">
                  <span>Total Amount</span>

                  <strong>
                    {formatCurrency(total)}
                  </strong>
                </div>

                {/* STOCK VALIDATION */}
                {hasStockErrors ? (
                  <div className="checkout-stock-error">
                    <strong>Checkout unavailable</strong>

                    <p>
                      Please resolve the stock warnings
                      before placing your order.
                    </p>
                  </div>
                ) : (
                  <Link
                    to="/checkout"
                    className="checkout-button"
                  >
                    Proceed to Checkout →
                  </Link>
                )}

                <div className="checkout-note">
                  <span>🔒</span>
                  Secure checkout experience
                </div>

                <div className="payment-information">
                  <p>Need help with your order?</p>
                  <span>
                    Contact our customer support team.
                  </span>
                </div>

              </aside>

            </div>

          )}

        </main>

        {/* FOOTER */}
        <footer className="cart-footer">

          <div className="cart-footer-brand">
            Shop<span>Ease</span>
          </div>

          <p>
            Making everyday shopping simple and enjoyable.
          </p>

          <div>
            © 2026 ShopEase. All rights reserved.
          </div>

        </footer>

      </div>

      <style>{`

        .cart-page {
          min-height: 100vh;
          background: #f8fafc;
          color: #172554;
          font-family: Arial, sans-serif;
        }

        /* HERO */

        .cart-hero {
          background: linear-gradient(
            110deg,
            #101a35,
            #172554,
            #1d4ed8
          );
          padding: 45px 9%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: white;
        }

        .cart-eyebrow {
          color: #fdba74;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .cart-hero h1 {
          font-size: 35px;
          margin: 13px 0;
        }

        .cart-hero p {
          color: #cbd5e1;
          font-size: 12px;
        }

        .cart-hero-icon {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          background: rgba(255,255,255,0.12);
          display: flex;
          justify-content: center;
          align-items: center;
          font-size: 48px;
        }

        /* CONTENT */

        .cart-content {
          padding: 50px 8%;
        }

        .cart-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 30px;
        }

        .section-label {
          color: #f97316;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .cart-heading h2 {
          font-size: 25px;
          margin: 10px 0;
        }

        .cart-heading p {
          color: #64748b;
          font-size: 12px;
        }

        .continue-shopping {
          color: #2563eb;
          font-size: 12px;
          font-weight: bold;
          text-decoration: none;
        }

        /* EMPTY CART */

        .empty-cart {
          background: white;
          padding: 75px 25px;
          text-align: center;
          border: 1px solid #edf0f5;
          border-radius: 14px;
        }

        .empty-cart-icon {
          width: 110px;
          height: 110px;
          border-radius: 50%;
          background: #eff6ff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 55px;
          margin: 0 auto 25px;
        }

        .empty-cart h2 {
          font-size: 22px;
          color: #172554;
        }

        .empty-cart p {
          color: #64748b;
          font-size: 12px;
          line-height: 1.8;
          max-width: 420px;
          margin: 12px auto 25px;
        }

        .shop-now-button {
          display: inline-block;
          padding: 14px 24px;
          background: #2563eb;
          color: white;
          border-radius: 7px;
          text-decoration: none;
          font-size: 12px;
          font-weight: bold;
          transition: 0.3s;
        }

        .shop-now-button:hover {
          background: #f97316;
          transform: translateY(-2px);
        }

        /* CART LAYOUT */

        .cart-layout {
          display: grid;
          grid-template-columns: 1fr 330px;
          gap: 25px;
          align-items: start;
        }

        .cart-items-section,
        .order-summary {
          background: white;
          border: 1px solid #edf0f5;
          border-radius: 12px;
          padding: 22px;
        }

        .cart-items-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #edf0f5;
          padding-bottom: 18px;
        }

        .cart-items-header h3 {
          font-size: 15px;
          margin: 0;
        }

        .cart-items-header span {
          color: #64748b;
          font-size: 11px;
        }

        /* STOCK WARNING */

        .cart-stock-warning {
          background: #fff7ed;
          border: 1px solid #fed7aa;
          border-left: 4px solid #f97316;
          border-radius: 8px;
          padding: 15px;
          margin-top: 18px;
        }

        .cart-stock-warning strong {
          color: #c2410c;
          font-size: 12px;
        }

        .cart-stock-warning p {
          color: #9a3412;
          font-size: 11px;
          line-height: 1.6;
          margin: 7px 0 0;
        }

        /* CART ITEM */

        .cart-item {
          display: grid;
          grid-template-columns: 85px minmax(120px, 1fr) auto auto auto;
          align-items: center;
          gap: 18px;
          padding: 22px 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .cart-product-image {
          width: 85px;
          height: 85px;
          background: linear-gradient(
            145deg,
            #eff6ff,
            #dbeafe
          );
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 40px;
        }

        .cart-product-label {
          color: #f97316;
          font-size: 8px;
          font-weight: bold;
          letter-spacing: 1px;
        }

        .cart-product-details h3 {
          color: #172554;
          font-size: 13px;
          margin: 7px 0;
        }

        .cart-product-details p {
          font-size: 10px;
          margin: 0 0 10px;
        }

        .stock-available {
          color: #15803d;
        }

        .stock-unavailable {
          color: #dc2626;
          font-weight: bold;
        }

        .stock-action-message {
          display: block;
          color: #b91c1c;
          font-size: 9px;
          line-height: 1.5;
          margin: -4px 0 9px;
        }

        .remove-button {
          border: none;
          background: transparent;
          color: #dc2626;
          font-size: 10px;
          cursor: pointer;
          padding: 0;
        }

        .remove-button:hover {
          color: #991b1b;
        }

        .cart-price span,
        .quantity-section > span,
        .cart-line-total span {
          display: block;
          color: #94a3b8;
          font-size: 9px;
          margin-bottom: 10px;
        }

        .cart-price strong,
        .cart-line-total strong {
          color: #172554;
          font-size: 12px;
        }

        /* QUANTITY */

        .quantity-control {
          display: flex;
          align-items: center;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          overflow: hidden;
        }

        .quantity-control button {
          width: 27px;
          height: 29px;
          background: #f8fafc;
          border: none;
          cursor: pointer;
          color: #2563eb;
          font-size: 16px;
        }

        .quantity-control button:hover:not(:disabled) {
          background: #dbeafe;
        }

        .quantity-control button:disabled {
          color: #cbd5e1;
          cursor: not-allowed;
        }

        .quantity-control span {
          min-width: 28px;
          text-align: center;
          font-size: 11px;
          font-weight: bold;
        }

        .quantity-limit {
          display: block;
          color: #94a3b8;
          font-size: 9px;
          margin-top: 7px;
        }

        /* BOTTOM ACTION */

        .cart-bottom-actions {
          padding-top: 20px;
        }

        .cart-bottom-actions a {
          color: #2563eb;
          text-decoration: none;
          font-size: 11px;
          font-weight: bold;
        }

        /* ORDER SUMMARY */

        .order-summary {
          box-shadow: 0 5px 20px rgba(15,23,42,0.04);
        }

        .summary-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 20px;
          border-bottom: 1px solid #edf0f5;
        }

        .summary-header h3 {
          font-size: 16px;
          margin: 0;
        }

        .summary-header span {
          font-size: 22px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 22px;
          font-size: 11px;
          color: #64748b;
        }

        .summary-row strong {
          color: #172554;
          text-align: right;
        }

        .shipping-message {
          background: #fff7ed;
          color: #c2410c;
          padding: 12px;
          border-radius: 7px;
          font-size: 10px;
          margin-top: 20px;
          line-height: 1.6;
        }

        .summary-divider {
          border-top: 1px solid #e2e8f0;
          margin: 22px 0;
        }

        .summary-total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .summary-total span {
          color: #172554;
          font-size: 13px;
          font-weight: bold;
        }

        .summary-total strong {
          color: #2563eb;
          font-size: 20px;
          text-align: right;
        }

        .checkout-button {
          display: block;
          text-align: center;
          background: linear-gradient(90deg, #1d4ed8, #2563eb);
          color: white;
          padding: 15px;
          border-radius: 8px;
          margin-top: 25px;
          text-decoration: none;
          font-size: 12px;
          font-weight: bold;
          transition: 0.3s;
        }

        .checkout-button:hover {
          background: #f97316;
          transform: translateY(-2px);
        }

        /* CHECKOUT STOCK ERROR */

        .checkout-stock-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 8px;
          padding: 14px;
          margin-top: 25px;
        }

        .checkout-stock-error strong {
          color: #b91c1c;
          font-size: 12px;
        }

        .checkout-stock-error p {
          color: #991b1b;
          font-size: 10px;
          line-height: 1.6;
          margin: 7px 0 0;
        }

        .checkout-note {
          text-align: center;
          color: #64748b;
          font-size: 10px;
          margin-top: 17px;
        }

        .payment-information {
          border-top: 1px solid #edf0f5;
          margin-top: 22px;
          padding-top: 18px;
          text-align: center;
        }

        .payment-information p {
          font-size: 11px;
          font-weight: bold;
          color: #334155;
        }

        .payment-information span {
          font-size: 10px;
          color: #94a3b8;
        }

        /* FOOTER */

        .cart-footer {
          background: #101a35;
          color: #cbd5e1;
          text-align: center;
          padding: 35px 15px 20px;
        }

        .cart-footer-brand {
          font-size: 24px;
          font-weight: bold;
          color: white;
        }

        .cart-footer-brand span {
          color: #fb923c;
        }

        .cart-footer p {
          font-size: 11px;
          margin: 12px 0 25px;
        }

        .cart-footer > div:last-child {
          border-top: 1px solid rgba(255,255,255,0.1);
          padding-top: 18px;
          font-size: 10px;
          color: #64748b;
        }

        /* RESPONSIVE */

        @media (max-width: 1100px) {
          .cart-layout {
            grid-template-columns: 1fr;
          }

          .order-summary {
            max-width: none;
          }
        }

        @media (max-width: 750px) {
          .cart-content {
            padding: 35px 5%;
          }

          .cart-item {
            grid-template-columns: 75px 1fr;
            gap: 14px;
          }

          .cart-product-image {
            width: 75px;
            height: 75px;
          }

          .cart-price,
          .quantity-section,
          .cart-line-total {
            margin-left: 89px;
          }

          .cart-heading {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (max-width: 480px) {
          .cart-hero {
            padding: 35px 6%;
          }

          .cart-hero h1 {
            font-size: 27px;
          }

          .cart-hero-icon {
            width: 65px;
            height: 65px;
            font-size: 30px;
          }

          .cart-items-section,
          .order-summary {
            padding: 15px;
          }
        }

      `}</style>
    </>
  );
}

export default CartPage;