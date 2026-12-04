import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCart } from "../../context/CartContext";
import { useOrders } from "../../context/OrderContext";
import { useProducts } from "../../context/ProductContext";

import { formatCurrency, normalizeCameroonPhone } from "../../utils/currency";
import { cartApi, ordersApi } from "../../services/api";

const FREE_SHIPPING_THRESHOLD = 100000;
const SHIPPING_FEE = 2500;

function CheckoutPage() {
  const { addOrder } = useOrders();

  const {
    cartItems,
    subtotal,
    clearCart,
  } = useCart();

  const { deductStock } = useProducts();

  const navigate = useNavigate();

  // Prevent duplicate submissions.
  const isSubmitting = useRef(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [stockError, setStockError] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    region: "",
    postalCode: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("CASH_ON_DELIVERY");

  const shippingFee =
    subtotal >= FREE_SHIPPING_THRESHOLD || cartItems.length === 0
      ? 0
      : SHIPPING_FEE;

  const total = subtotal + shippingFee;

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  // Server-authoritative checkout: the backend recalculates prices, shipping and stock.
  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting.current || cartItems.length === 0) return;
    if (!localStorage.getItem("shopease_access_token")) {
      setStockError("Please sign in before placing your order.");
      navigate("/login");
      return;
    }
    isSubmitting.current = true; setIsProcessing(true); setStockError("");
    try {
      // Synchronize a guest/local cart once if the server cart is empty.
      const serverCart = await cartApi.get();
      const serverItems = serverCart?.items || serverCart?.cartItems || [];
      if (serverItems.length === 0) {
        for (const item of cartItems) await cartApi.add(item.productId, item.quantity);
      }
      const order = await ordersApi.checkout({
        recipientName: `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim(),
        recipientPhone: normalizeCameroonPhone(formData.phone.trim()),
        addressLine1: formData.address.trim(),
        addressLine2: formData.postalCode.trim() || null,
        city: formData.city.trim(),
        region: formData.region.trim(),
        country: "Cameroon",
        deliveryNote: "",
        paymentMethod,
      });
      let payment = null;
      if (paymentMethod === "MTN_MOMO") {
        payment = await ordersApi.startMtnPayment(order.id, normalizeCameroonPhone(formData.phone.trim()));
      }
      const confirmation = {
        ...order,
        customer: { ...formData },
        paymentStatus: payment?.status || (paymentMethod === "CASH_ON_DELIVERY" ? "PENDING" : "PENDING"),
        paymentReference: payment?.transactionReference,
        paymentMethod,
        items: order.items || [],
      };
      localStorage.setItem("shopease_last_order", JSON.stringify(confirmation));
      await clearCart();
      navigate(`/order-confirmation/${order.id}`);
    } catch (error) {
      setStockError(error.message || "Checkout failed. Please review your cart and try again.");
      isSubmitting.current = false; setIsProcessing(false);
    }
  }

  // EMPTY CART
  if (cartItems.length === 0) {
    return (
      <div className="checkout-empty">
        <div className="empty-icon">🛒</div>

        <h2>Your cart is empty</h2>

        <p>
          Add some products before proceeding to checkout.
        </p>

        <Link to="/products">
          Explore Products
        </Link>

        <style>{`
          .checkout-empty {
            min-height: 70vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 30px;
            background: #f8fafc;
          }

          .empty-icon {
            font-size: 55px;
            margin-bottom: 15px;
          }

          .checkout-empty h2 {
            color: #172554;
            font-size: 30px;
          }

          .checkout-empty p {
            color: #64748b;
          }

          .checkout-empty a {
            background: #2563eb;
            color: white;
            padding: 13px 25px;
            border-radius: 9px;
            text-decoration: none;
            margin-top: 15px;
            font-weight: 700;
          }

          .checkout-empty a:hover {
            background: #f97316;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="checkout-page">

      {/* HEADER */}

      <div className="checkout-header">
        <div>
          <span>SHOPEASE CHECKOUT</span>

          <h1>Complete Your Order</h1>

          <p>
            Provide your delivery and payment information.
          </p>
        </div>

        <div className="secure-label">
          🔒 Secure Checkout
        </div>
      </div>

      <form onSubmit={handleSubmit}>

        <div className="checkout-layout">

          {/* DELIVERY INFORMATION */}

          <div className="checkout-left">

            <section className="delivery-section">

              <div className="section-heading">
                <div className="heading-icon">📦</div>

                <div>
                  <h2>Delivery Information</h2>

                  <p>
                    Where should we deliver your order?
                  </p>
                </div>
              </div>

              <div className="form-grid">

                <div className="form-group">
                  <label>First Name</label>

                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Last Name</label>

                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Enter last name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Phone Number</label>

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label>Street Address</label>

                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="House number, street name..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label>City</label>

                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Region</label>

                  <input
                    type="text"
                    name="region"
                    value={formData.region}
                    onChange={handleChange}
                    placeholder="Enter region"
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label>Postal Code (Optional)</label>

                  <input
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleChange}
                    placeholder="Enter postal code"
                  />
                </div>

              </div>

              <div className="delivery-notice">
                🚚 Please ensure your delivery information is
                correct before submitting.
              </div>

            </section>

            {/* PAYMENT METHOD */}

            <section className="payment-section">

              <div className="section-heading">
                <div className="heading-icon">💳</div>

                <div>
                  <h2>Payment Method</h2>

                  <p>
                    Choose how you would like to pay.
                  </p>
                </div>
              </div>

              <div className="payment-options">

                <label
                  className={`payment-option ${
                    paymentMethod === "CASH_ON_DELIVERY"
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CASH_ON_DELIVERY"
                    checked={
                      paymentMethod === "CASH_ON_DELIVERY"
                    }
                    onChange={(event) =>
                      setPaymentMethod(event.target.value)
                    }
                  />

                  <div className="payment-icon">💵</div>

                  <div className="payment-info">
                    <h3>Cash on Delivery</h3>

                    <p>
                      Pay when your order arrives.
                    </p>
                  </div>

                  <span className="payment-check">✓</span>
                </label>

                <label
                  className={`payment-option ${
                    paymentMethod === "MTN_MOMO"
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="MTN_MOMO"
                    checked={
                      paymentMethod === "MTN_MOMO"
                    }
                    onChange={(event) =>
                      setPaymentMethod(event.target.value)
                    }
                  />

                  <div className="payment-icon">📱</div>

                  <div className="payment-info">
                    <h3>MTN Mobile Money</h3>

                    <p>
                      Pay using your MTN MoMo account.
                    </p>
                  </div>

                  <span className="payment-check">✓</span>
                </label>

              </div>

              <div className="payment-notice">
                🔐 MTN MoMo requests are handled by the ShopEase
                backend. Approve the payment prompt on your phone;
                the order page shows the latest payment status.
              </div>

            </section>

          </div>

          {/* ORDER SUMMARY */}

          <aside className="order-summary">

            <h2>Order Summary</h2>

            <p className="summary-subtitle">
              {cartItems.length} different product(s)
            </p>

            <div className="summary-products">

              {cartItems.map((item) => (
                <div
                  className="summary-product"
                  key={item.productId}
                >
                  <div className="product-details">
                    <h4>{item.productName}</h4>

                    <span>
                      Quantity: {item.quantity}
                    </span>
                  </div>

                  <strong>
                    {formatCurrency(
                      item.unitPrice * item.quantity
                    )}
                  </strong>
                </div>
              ))}

            </div>

            <div className="summary-divider"></div>

            <div className="summary-row">
              <span>Subtotal</span>

              <strong>
                {formatCurrency(subtotal)}
              </strong>
            </div>

            <div className="summary-row">
              <span>Delivery Fee</span>

              <strong
                className={
                  shippingFee === 0 ? "free-shipping" : ""
                }
              >
                {shippingFee === 0
                  ? "FREE"
                  : formatCurrency(shippingFee)}
              </strong>
            </div>

            {subtotal < FREE_SHIPPING_THRESHOLD && (
              <div className="shipping-message">
                Add{" "}

                <strong>
                  {formatCurrency(
                    FREE_SHIPPING_THRESHOLD - subtotal
                  )}
                </strong>{" "}

                more to qualify for free delivery.
              </div>
            )}

            <div className="summary-divider"></div>

            <div className="total-row">
              <span>Total</span>

              <strong>
                {formatCurrency(total)}
              </strong>
            </div>

            <div className="selected-payment">
              <span>Payment method</span>

              <strong>{paymentMethod}</strong>
            </div>

            {/* STOCK ERROR */}

            {stockError && (
              <div className="stock-error" role="alert">
                ⚠️ {stockError}
              </div>
            )}

            {/* PLACE ORDER */}

            <button
              type="submit"
              className="place-order-btn"
              disabled={isProcessing}
            >
              {isProcessing
                ? "Processing Order..."
                : "Place Order →"}
            </button>

            <p className="terms-text">
              By placing your order, you confirm that your
              delivery and payment information is accurate.
            </p>

            <Link to="/cart" className="back-to-cart">
              ← Return to Cart
            </Link>

          </aside>

        </div>

      </form>

      <style>{`

        * {
          box-sizing: border-box;
        }

        .checkout-page {
          min-height: 100vh;
          background: #f1f5fb;
          padding: 45px 6%;
          color: #172554;
        }

        .checkout-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 35px;
          gap: 20px;
        }

        .checkout-header span {
          color: #f97316;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .checkout-header h1 {
          font-size: 34px;
          margin: 10px 0;
        }

        .checkout-header p {
          color: #64748b;
          margin: 0;
        }

        .secure-label {
          background: #dcfce7;
          color: #15803d;
          padding: 12px 18px;
          border-radius: 30px;
          font-weight: 700;
          font-size: 13px;
        }

        .checkout-layout {
          display: grid;
          grid-template-columns: 1.7fr 1fr;
          gap: 28px;
          align-items: start;
        }

        .checkout-left {
          display: flex;
          flex-direction: column;
          gap: 25px;
        }

        .delivery-section,
        .payment-section,
        .order-summary {
          background: white;
          padding: 30px;
          border-radius: 18px;
          box-shadow: 0 8px 30px rgba(15, 23, 42, 0.05);
        }

        .section-heading {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 30px;
        }

        .heading-icon {
          width: 48px;
          height: 48px;
          background: #eff6ff;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 23px;
        }

        .section-heading h2 {
          margin: 0 0 6px;
          font-size: 21px;
        }

        .section-heading p {
          color: #64748b;
          margin: 0;
          font-size: 13px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .form-group label {
          font-size: 13px;
          font-weight: 700;
          color: #334155;
        }

        .form-group input {
          width: 100%;
          padding: 14px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          outline: none;
          font-size: 14px;
          transition: 0.2s;
        }

        .form-group input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .full-width {
          grid-column: span 2;
        }

        .delivery-notice,
        .payment-notice {
          margin-top: 30px;
          padding: 16px;
          background: #eff6ff;
          border-radius: 10px;
          color: #1d4ed8;
          font-size: 13px;
          line-height: 1.6;
        }

        /* PAYMENT METHODS */

        .payment-options {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .payment-option {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 18px;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          cursor: pointer;
          transition: 0.2s;
        }

        .payment-option:hover {
          border-color: #2563eb;
          background: #f8fbff;
        }

        .payment-option.selected {
          border-color: #2563eb;
          background: #eff6ff;
          box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.08);
        }

        .payment-option input {
          width: 18px;
          height: 18px;
          accent-color: #2563eb;
          cursor: pointer;
          flex-shrink: 0;
        }

        .payment-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 10px;
          font-size: 22px;
          flex-shrink: 0;
        }

        .payment-info {
          flex: 1;
        }

        .payment-info h3 {
          margin: 0 0 5px;
          font-size: 14px;
          color: #172554;
        }

        .payment-info p {
          margin: 0;
          font-size: 12px;
          color: #64748b;
        }

        .payment-check {
          display: none;
          color: #2563eb;
          font-size: 20px;
          font-weight: 900;
        }

        .payment-option.selected .payment-check {
          display: block;
        }

        /* ORDER SUMMARY */

        .order-summary {
          position: sticky;
          top: 25px;
        }

        .order-summary h2 {
          margin: 0 0 8px;
          font-size: 22px;
        }

        .summary-subtitle {
          color: #64748b;
          font-size: 13px;
          margin-bottom: 25px;
        }

        .summary-products {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .summary-product {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          align-items: center;
        }

        .product-details h4 {
          margin: 0 0 6px;
          font-size: 14px;
        }

        .product-details span {
          color: #64748b;
          font-size: 12px;
        }

        .summary-product strong {
          font-size: 13px;
          white-space: nowrap;
        }

        .summary-divider {
          height: 1px;
          background: #e2e8f0;
          margin: 22px 0;
        }

        .summary-row,
        .total-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 18px;
          font-size: 14px;
          gap: 10px;
        }

        .summary-row span {
          color: #64748b;
        }

        .free-shipping {
          color: #16a34a;
        }

        .shipping-message {
          background: #fff7ed;
          color: #c2410c;
          padding: 12px;
          border-radius: 8px;
          font-size: 12px;
          line-height: 1.6;
          margin-top: 15px;
        }

        .total-row {
          font-size: 18px;
          font-weight: 800;
        }

        .total-row strong {
          color: #2563eb;
          font-size: 22px;
        }

        .selected-payment {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 14px;
          background: #f8fafc;
          border-radius: 9px;
          margin-bottom: 15px;
          font-size: 12px;
        }

        .selected-payment span {
          color: #64748b;
        }

        .selected-payment strong {
          color: #172554;
          text-align: right;
        }

        /* STOCK ERROR */

        .stock-error {
          background: #fee2e2;
          color: #b91c1c;
          padding: 14px;
          border-radius: 9px;
          font-size: 13px;
          line-height: 1.5;
          margin: 15px 0;
          border: 1px solid #fecaca;
        }

        /* PLACE ORDER BUTTON */

        .place-order-btn {
          width: 100%;
          background: linear-gradient(135deg, #1d4ed8, #2563eb);
          border: none;
          color: white;
          padding: 16px;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          margin-top: 10px;
          transition: 0.3s;
        }

        .place-order-btn:hover:not(:disabled) {
          background: #f97316;
          transform: translateY(-2px);
        }

        .place-order-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .terms-text {
          text-align: center;
          color: #94a3b8;
          font-size: 11px;
          line-height: 1.6;
          margin-top: 18px;
        }

        .back-to-cart {
          display: block;
          text-align: center;
          color: #2563eb;
          text-decoration: none;
          font-weight: 700;
          font-size: 13px;
          margin-top: 20px;
        }

        @media (max-width: 900px) {
          .checkout-layout {
            grid-template-columns: 1fr;
          }

          .order-summary {
            position: static;
          }
        }

        @media (max-width: 600px) {
          .checkout-page {
            padding: 30px 5%;
          }

          .checkout-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .checkout-header h1 {
            font-size: 27px;
          }

          .delivery-section,
          .payment-section,
          .order-summary {
            padding: 22px 17px;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .full-width {
            grid-column: span 1;
          }

          .payment-option {
            padding: 14px 10px;
            gap: 10px;
          }

          .payment-icon {
            width: 36px;
            height: 36px;
            font-size: 19px;
          }
        }

      `}</style>

    </div>
  );
}

export default CheckoutPage;