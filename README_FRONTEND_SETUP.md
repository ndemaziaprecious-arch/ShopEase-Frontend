# ShopEase React Frontend

This is the React + Vite customer, seller and administrator frontend for the ShopEase Spring Boot API. Orange Money is intentionally excluded for now; the customer payment options are MTN MoMo and Cash on Delivery.

## Requirements

- Node.js 22.12 or later (Vite 8 requirement)
- npm
- ShopEase Spring Boot backend running on `http://localhost:8080`
- PostgreSQL and the backend's required environment variables configured on the backend side

## Run locally

1. Extract this ZIP.
2. Open the extracted `ShopEase-Frontend-Complete` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install dependencies:

   ```powershell
   npm install
   ```

5. Start the Spring Boot backend on port `8080`.
6. Start the frontend:

   ```powershell
   npm run dev
   ```

7. Open `http://localhost:5173`.

The Vite development server proxies `/api/*` requests to `http://localhost:8080`. The default API base is `/api/v1`. To use a remote backend, copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the full backend API base, for example `https://api.example.com/api/v1`.

## Included frontend functionality

### Customer
- Registration, email verification, login, token refresh and password reset.
- Product browsing, category filters, product details, product images and published reviews.
- Guest cart with merge into the authenticated server cart.
- Server-side checkout with Cameroon phone normalization, XAF totals, MTN MoMo and Cash on Delivery.
- Order history, payment status, order cancellation, delivery tracking and return requests.
- Customer notifications and read/unread handling.

### Seller
- Seller application form and application status.
- Seller subscription plans, MTN MoMo subscription payment and status polling.
- Seller dashboard summary, product create/edit/archive, image upload and listing status/rejection reasons.
- Seller inventory and low-stock information.
- Seller order view and fulfilment status updates.

### Administrator
- Dashboard summary.
- ShopEase-owned product and category management.
- Seller application approval/rejection and seller listing moderation.
- Order status management, delivery creation and tracking updates.
- Inventory and low-stock adjustment.
- Return review and manual refund-reference recording.
- Customer review moderation.
- Notifications and MTN subscription-payment reconciliation.

## Important backend/API notes

- The frontend expects the ShopEase backend API routes and DTOs supplied with the user's backend source. Start the backend before expecting live records to load.
- Product stock is not exposed in the public product response. Cart availability is therefore revalidated by the backend during checkout.
- The backend's payment reconciliation API accepts a seller-subscription payment transaction UUID. It does not provide an administrator-wide payment transaction listing endpoint; the payment dashboard therefore shows available order aggregates and offers reconciliation by transaction UUID.
- Refund completion records a manually processed refund reference. It does not initiate a MoMo refund automatically.
- Seller accounts should sign out and sign back in after an administrator approves the application so their refreshed JWT includes the SELLER role.
- Orange Money integration is deferred until after frontend development, as requested.

## Production build

```powershell
npm run build
```

The generated production files are written to `dist/`. Configure your production web server to serve the static files and route API calls to the backend. Do not place backend secrets or API credentials in frontend environment variables.
