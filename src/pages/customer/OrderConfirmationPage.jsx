import { Link, useParams, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { ordersApi } from "../../services/api";
import { useOrders } from "../../context/OrderContext";
import { formatCurrency } from "../../utils/currency";

function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { getOrderByNumber } = useOrders();
  const [remoteOrder, setRemoteOrder] = useState(() => { try { return JSON.parse(localStorage.getItem("shopease_last_order") || "null"); } catch { return null; } });
  useEffect(() => { let active = true; if (orderNumber && orderNumber.includes("-")) { ordersApi.get(orderNumber).then(value => { if (active) setRemoteOrder(value); }).catch(() => {}); } return () => { active = false; }; }, [orderNumber]);
  const order = remoteOrder || getOrderByNumber(orderNumber);

  // Redirect if the order does not exist.
  if (!order) {
    return <Navigate to="/products" replace />;
  }

  const customer = order.customer || { firstName: order.recipientName, phone: order.recipientPhone, address: order.addressLine1, city: order.city, region: order.region };
  const items = order.items || [];

  const orderStatus = order.status || "PENDING";
  const paymentMethod = order.paymentMethod || "Cash on Delivery";
  const paymentStatus = order.paymentStatus || "Pending";

  return (
    <div className="confirmation-page">

      <div className="confirmation-container">

        {/* SUCCESS HEADER */}

        <div className="success-header">

          <div className="success-icon">✓</div>

          <span className="success-label">
            ORDER CONFIRMED
          </span>

          <h1>Thank you for your order!</h1>

          <p>
            Your order has been successfully placed.
            Keep your order reference for future enquiries.
          </p>

          <div className="order-reference">
            <span>ORDER REFERENCE</span>
            <strong>{order.orderNumber}</strong>
          </div>

        </div>

        {/* ORDER INFORMATION */}

        <div className="confirmation-grid">

          {/* DELIVERY INFORMATION */}

          <section className="confirmation-card">

            <h2>Delivery Information</h2>

            <div className="information-content">

              <p>
                <strong>Customer:</strong>{" "}
                {customer.firstName} {customer.lastName}
              </p>

              <p>
                <strong>Email:</strong> {customer.email}
              </p>

              <p>
                <strong>Phone:</strong> {customer.phone}
              </p>

              <p>
                <strong>Address:</strong> {customer.address}
              </p>

              <p>
                <strong>City:</strong> {customer.city}
              </p>

              <p>
                <strong>Region:</strong> {customer.region}
              </p>

              {customer.postalCode && (
                <p>
                  <strong>Postal Code:</strong>{" "}
                  {customer.postalCode}
                </p>
              )}

            </div>

          </section>

          {/* ORDER INFORMATION */}

          <section className="confirmation-card">

            <h2>Order Information</h2>

            <div className="information-content">

              <p>
                <strong>Order Number:</strong>{" "}
                {order.orderNumber}
              </p>

              <p>
                <strong>Order Date:</strong>{" "}
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleString()
                  : "Not available"}
              </p>

              <p>
                <strong>Order Status:</strong>{" "}
                <span className={`status-badge ${orderStatus.toLowerCase()}`}>
                  {orderStatus}
                </span>
              </p>

              <p>
                <strong>Payment Method:</strong>{" "}
                {paymentMethod}
              </p>

              <p>
                <strong>Payment Status:</strong>{" "}
                <span className="payment-status">
                  {paymentStatus}
                </span>
              </p>

            </div>

          </section>

        </div>

        {/* ORDERED PRODUCTS */}

        <section className="confirmation-card products-card">

          <h2>Items Ordered</h2>

          {items.length === 0 ? (
            <p>No products found for this order.</p>
          ) : (

            <div className="ordered-products">

              {items.map((item, index) => (

                <div
                  className="ordered-product"
                  key={item.productId ?? index}
                >

                  <div className="ordered-product-info">

                    <h3>{item.productName}</h3>

                    <span>
                      Quantity: {item.quantity}
                    </span>

                  </div>

                  <strong>
                    {formatCurrency(
                      Number(item.lineTotalXaf ?? (Number(item.unitPriceXaf ?? item.unitPrice) * Number(item.quantity)))
                    )}
                  </strong>

                </div>

              ))}

            </div>

          )}

          {/* ORDER TOTALS */}

          <div className="order-total-section">

            <div className="total-line">
              <span>Subtotal</span>

              <strong>
                {formatCurrency(order.subtotalXaf ?? order.subtotal ?? 0)}
              </strong>
            </div>

            <div className="total-line">
              <span>Delivery Fee</span>

              <strong>
                {Number(order.shippingFeeXaf ?? order.shippingFee ?? 0) === 0
                  ? "FREE"
                  : formatCurrency(order.shippingFeeXaf ?? order.shippingFee ?? 0)}
              </strong>
            </div>

            <div className="final-total">

              <span>Total Amount</span>

              <strong>
                {formatCurrency(order.totalXaf ?? order.total ?? 0)}
              </strong>

            </div>

          </div>

        </section>

        {/* ACTION BUTTONS */}

        <div className="confirmation-actions">

          <Link
            to="/products"
            className="continue-shopping"
          >
            Continue Shopping
          </Link>

          <Link
            to="/my-orders"
            className="view-orders-button"
          >
            View My Orders
          </Link>

          <button
            className="print-button"
            onClick={() => window.print()}
          >
            Print Order Details
          </button>

        </div>

        <p className="confirmation-note">
          Thank you for choosing ShopEase. We appreciate your business!
        </p>

      </div>

      <style>{`

        * {
          box-sizing: border-box;
        }

        .confirmation-page {
          min-height: 100vh;
          background: #f1f5fb;
          padding: 50px 6%;
          color: #172554;
        }

        .confirmation-container {
          max-width: 1000px;
          margin: auto;
        }

        .success-header {
          text-align: center;
          background: white;
          padding: 45px 25px;
          border-radius: 20px;
          box-shadow: 0 8px 30px rgba(15, 23, 42, 0.05);
          margin-bottom: 25px;
        }

        .success-icon {
          width: 75px;
          height: 75px;
          background: #dcfce7;
          color: #16a34a;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          font-size: 42px;
          font-weight: bold;
        }

        .success-label {
          color: #16a34a;
          font-weight: 800;
          font-size: 12px;
          letter-spacing: 2px;
        }

        .success-header h1 {
          font-size: 32px;
          margin: 12px 0;
        }

        .success-header p {
          color: #64748b;
          line-height: 1.7;
        }

        .order-reference {
          display: inline-flex;
          flex-direction: column;
          gap: 7px;
          margin-top: 15px;
          background: #eff6ff;
          padding: 15px 30px;
          border-radius: 10px;
        }

        .order-reference span {
          font-size: 11px;
          color: #64748b;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .order-reference strong {
          color: #2563eb;
          font-size: 19px;
        }

        .confirmation-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px;
          margin-bottom: 22px;
        }

        .confirmation-card {
          background: white;
          padding: 27px;
          border-radius: 16px;
          box-shadow: 0 8px 30px rgba(15, 23, 42, 0.04);
        }

        .confirmation-card h2 {
          font-size: 19px;
          margin: 0 0 22px;
        }

        .information-content p {
          font-size: 13px;
          color: #64748b;
          line-height: 1.7;
          margin: 12px 0;
          overflow-wrap: anywhere;
        }

        .information-content strong {
          color: #172554;
        }

        /* ORDER STATUS */

        .status-badge {
          display: inline-block;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 800;
          background: #fef3c7;
          color: #d97706;
        }

        .status-badge.processing {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .status-badge.shipped {
          background: #ede9fe;
          color: #7c3aed;
        }

        .status-badge.delivered {
          background: #dcfce7;
          color: #15803d;
        }

        .status-badge.cancelled {
          background: #fee2e2;
          color: #dc2626;
        }

        .payment-status {
          display: inline-block;
          background: #f1f5f9;
          color: #475569;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        /* ORDERED PRODUCTS */

        .products-card {
          margin-bottom: 25px;
        }

        .ordered-products {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .ordered-product {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding-bottom: 17px;
          border-bottom: 1px solid #e2e8f0;
        }

        .ordered-product-info h3 {
          font-size: 14px;
          margin: 0 0 7px;
        }

        .ordered-product-info span {
          color: #64748b;
          font-size: 12px;
        }

        .ordered-product > strong {
          white-space: nowrap;
          font-size: 14px;
        }

        /* TOTALS */

        .order-total-section {
          max-width: 400px;
          margin-left: auto;
          margin-top: 25px;
        }

        .total-line,
        .final-total {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
          font-size: 14px;
        }

        .total-line span {
          color: #64748b;
        }

        .final-total {
          border-top: 1px solid #e2e8f0;
          padding-top: 20px;
          font-size: 18px;
          font-weight: 800;
        }

        .final-total strong {
          color: #2563eb;
          font-size: 22px;
        }

        /* ACTION BUTTONS */

        .confirmation-actions {
          display: flex;
          justify-content: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-top: 30px;
        }

        .continue-shopping,
        .view-orders-button,
        .print-button {
          border: none;
          padding: 14px 25px;
          border-radius: 9px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
          transition: 0.3s;
        }

        .continue-shopping {
          background: #2563eb;
          color: white;
        }

        .continue-shopping:hover {
          background: #1d4ed8;
          transform: translateY(-2px);
        }

        .view-orders-button {
          background: #eff6ff;
          color: #2563eb;
        }

        .view-orders-button:hover {
          background: #dbeafe;
        }

        .print-button {
          background: white;
          color: #172554;
          border: 1px solid #e2e8f0;
        }

        .print-button:hover {
          background: #f97316;
          color: white;
        }

        .confirmation-note {
          text-align: center;
          color: #64748b;
          font-size: 13px;
          margin-top: 30px;
        }

        @media (max-width: 700px) {

          .confirmation-page {
            padding: 30px 5%;
          }

          .confirmation-grid {
            grid-template-columns: 1fr;
          }

          .success-header h1 {
            font-size: 25px;
          }

          .confirmation-card {
            padding: 22px 18px;
          }

        }

        @media print {

          .confirmation-page {
            background: white;
            padding: 0;
          }

          .confirmation-actions {
            display: none;
          }

          .confirmation-card,
          .success-header {
            box-shadow: none;
            border: 1px solid #e2e8f0;
          }

        }

      `}</style>

    </div>
  );
}

export default OrderConfirmationPage;