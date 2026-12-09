# Dashora

Dashora is a responsive quick-commerce storefront MVP: a fictional neighbourhood shop for groceries and everyday essentials, designed around the idea “Freshness meets speed.” It is a demo application, not a real retailer.

## Technology

- React 18 and Vite
- JavaScript, HTML, and custom responsive CSS
- React Router for page navigation
- Framer Motion for restrained interface animations
- Lucide React for icons
- Local JavaScript product data and `localStorage` cart persistence

## Run locally

Install Node.js LTS, then from this folder. In Windows PowerShell, use the `.cmd` shims:

```bash
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. Create a production build with `npm.cmd run build`; preview it with `npm.cmd run preview`. Other terminals can use `npm` without the `.cmd` suffix.

## Features

- Original Dashora wordmark, responsive storefront, delivery-location demo, and 10-minute hero
- Eight clickable product categories and 23 sample grocery products
- Live product/category search, category filters, and a no-results state
- Slide-out cart with quantity controls, remove actions, free-delivery threshold, and persistent cart state
- Validated demo checkout, generated order ID, and order confirmation page
- Responsive product layout and mobile navigation controls

## Project structure

```text
public/dashora-mark.svg
src/
  components/   Header, footer, product card, cart drawer
  context/      Persistent cart state
  data/         Categories and sample products
  pages/        Home, checkout, order confirmation
  styles/       Global styles and responsive layouts
  App.jsx
  main.jsx
```

## MVP limitations

The location and catalogue are sample data. Product photography and web fonts load from Unsplash and Google Fonts. Checkout is simulated: it does not charge a payment method, create a server-side order, or dispatch a delivery. Profile and social links are demonstration affordances.

## Future roadmap

Keep future work isolated in feature branches: user authentication, backend APIs and database, admin and inventory tools, order tracking/history, payment integration, recommendations, and delivery management. Add each feature behind a clear module boundary before integrating it with this frontend.
