# Dashora

Dashora is a responsive quick-commerce storefront MVP: a fictional neighbourhood shop for groceries and everyday essentials, designed around the idea “Freshness meets speed.” The `backend` branch adds local product, inventory, and demo-order APIs plus an admin dashboard. Dashora is a demo application, not a real retailer.

## Technology

- React 18 and Vite
- JavaScript, HTML, and custom responsive CSS
- React Router for page navigation
- Framer Motion for restrained interface animations
- Lucide React for icons
- A local JSON-backed product catalogue, inventory, and demo-order store
- `localStorage` cart persistence
- Node.js built-in HTTP and crypto APIs for local account storage, password hashing, and HTTP-only cookie sessions

## Run locally

Install Node.js LTS, then from this folder. Configure admin credentials in the same PowerShell terminal before starting the development servers. Use a unique local password:

```bash
$env:DASHORA_ADMIN_EMAIL = "admin@example.com"
$env:DASHORA_ADMIN_PASSWORD = "choose-a-long-local-password"
npm.cmd install
npm.cmd run dev
```

The dev command starts Vite, the customer-authentication API (`127.0.0.1:3001`), and the commerce API (`127.0.0.1:3002`). Open the local URL printed by Vite and visit `/admin` to sign in to the dashboard. Admin credentials are read only by the commerce server; they are not embedded in the frontend. If either credential is missing, admin sign-in is disabled. Run the API tests with `npm.cmd test`. Create a production frontend build with `npm.cmd run build`; preview it with `npm.cmd run preview`. Other terminals can use `npm` without the `.cmd` suffix.

## Features

- Original Dashora wordmark, responsive storefront, delivery-location demo, and 10-minute hero
- Eight clickable product categories and 23 sample grocery products
- Live product/category search, category filters, and a no-results state
- Slide-out cart with quantity controls, remove actions, free-delivery threshold, and persistent cart state
- Validated demo checkout, generated order ID, and order confirmation page
- Account registration and sign-in with server-side scrypt password hashes, HTTP-only `SameSite=Lax` sessions, and editable customer profiles
- Product catalogue REST API with public reads and admin-only create, update, and delete operations
- Inventory REST API with admin-only stock updates; checkout validates availability and decrements stock atomically
- Persisted demo orders with server-calculated totals, admin order listing, status updates, and inventory restoration when an order is cancelled
- Admin dashboard at `/admin` for catalogue, inventory, and order management, protected by server-configured credentials and an HTTP-only session cookie
- Responsive product layout and mobile navigation controls

## Commerce API

- `GET /api/products` and `GET /api/products/:id` — public catalogue reads, including current stock
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id` — admin-only catalogue management
- `GET /api/inventory` and `PATCH /api/inventory/:productId` — admin-only inventory management
- `POST /api/orders` — validates stock and customer details, creates a demo order, and deducts inventory
- `GET /api/orders` and `PATCH /api/orders/:id` — admin-only order management
- `GET /api/admin/session`, `POST /api/admin/session`, `DELETE /api/admin/session` — admin session management

## Project structure

```text
public/dashora-mark.svg
server/
  auth-server.js   Local auth API, scrypt hashing, and cookie sessions
  index.js         Customer-auth API startup
  auth-server.test.js
  commerce-server.js       Product, inventory, order, and admin APIs
  commerce-index.js        Commerce API startup
  commerce-server.test.js
src/
  components/   Header, footer, product card, cart drawer
  context/      Persistent cart state and auth session
  data/         Categories and sample products
  pages/        Storefront, checkout, admin dashboard, order confirmation, auth, profile
  styles/       Global styles and responsive layouts
  App.jsx
  main.jsx
```

Commerce and user data are stored locally under the ignored `server/data/` directory. The commerce store is separate from authentication storage so this feature can be merged with minimal overlap in the auth implementation.

## MVP limitations

The location and catalogue are sample data. Product photography and web fonts load from Unsplash and Google Fonts. Checkout creates a persisted demo order but does not charge a payment method or dispatch a delivery. Accounts and admin access are for local demonstration only: user records (including salted password hashes) and commerce data are stored in ignored JSON files, while sessions are held in memory and end when the APIs restart. There is no email verification, password recovery, or production-ready administrator lifecycle. Do not expose these development APIs to the public internet or use them for real customer accounts; a production launch needs a managed database, TLS, durable sessions, recovery/verification flows, and deployment security review.

## Future roadmap

Keep future work isolated in feature branches: migrate local accounts, commerce data, and sessions to production services; add email verification and password recovery; then build order tracking/history, payment integration, recommendations, and delivery management. Add each feature behind a clear module boundary before integrating it with this frontend.
