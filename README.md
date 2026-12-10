# Dashora

Dashora is a responsive quick-commerce storefront MVP: a fictional neighbourhood shop for groceries and everyday essentials, designed around the idea “Freshness meets speed.” The `userauth` branch adds a local API for demo registration, sign-in, and customer profiles. Dashora is a demo application, not a real retailer.

## Technology

- React 18 and Vite
- JavaScript, HTML, and custom responsive CSS
- React Router for page navigation
- Framer Motion for restrained interface animations
- Lucide React for icons
- Local JavaScript product data and `localStorage` cart persistence
- Node.js built-in HTTP and crypto APIs for local account storage, password hashing, and HTTP-only cookie sessions

## Run locally

Install Node.js LTS, then from this folder. In Windows PowerShell, use the `.cmd` shims:

```bash
npm.cmd install
npm.cmd run dev
```

The dev command starts both the Vite frontend and the local authentication API. Open the local URL printed by Vite. Run the authentication API tests with `npm.cmd test`. Create a production frontend build with `npm.cmd run build`; preview it with `npm.cmd run preview`. Other terminals can use `npm` without the `.cmd` suffix.

## Features

- Original Dashora wordmark, responsive storefront, delivery-location demo, and 10-minute hero
- Eight clickable product categories and 23 sample grocery products
- Live product/category search, category filters, and a no-results state
- Slide-out cart with quantity controls, remove actions, free-delivery threshold, and persistent cart state
- Validated demo checkout, generated order ID, and order confirmation page
- Account registration and sign-in with server-side scrypt password hashes, HTTP-only `SameSite=Lax` sessions, and editable customer profiles
- Responsive product layout and mobile navigation controls

## Project structure

```text
public/dashora-mark.svg
server/
  auth-server.js   Local auth API, scrypt hashing, and cookie sessions
  index.js         API startup
  auth-server.test.js
src/
  components/   Header, footer, product card, cart drawer
  context/      Persistent cart state and auth session
  data/         Categories and sample products
  pages/        Home, checkout, order confirmation, sign-in, registration, profile
  styles/       Global styles and responsive layouts
  App.jsx
  main.jsx
```

## MVP limitations

The location and catalogue are sample data. Product photography and web fonts load from Unsplash and Google Fonts. Checkout is simulated: it does not charge a payment method, create an order, or dispatch a delivery. Accounts are for local demonstration only: user records (including salted password hashes) are stored in the ignored `server/data/users.json` file, while sessions are held in memory and end when the API restarts. There is no email verification or password recovery. Do not expose this development API to the public internet or use it for real customer accounts; a production launch needs a managed database, TLS, durable sessions, recovery/verification flows, and deployment security review.

## Future roadmap

Keep future work isolated in feature branches: migrate local accounts and sessions to a production database/auth provider, add email verification and password recovery, then build admin and inventory tools, order tracking/history, payment integration, recommendations, and delivery management. Add each feature behind a clear module boundary before integrating it with this frontend.
