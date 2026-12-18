# Smart Inventory & Order Management System

A full-stack inventory and order management application built with the MERN stack. Users can manage products and stock, create orders, monitor low-stock items, and review sales and inventory statistics.

## Features

- User registration and login with bcrypt password hashing and JWT authentication.
- Persistent frontend sessions validated through the current-user API.
- Owner-scoped product and order APIs.
- Product search, category filtering, stock adjustment, and low-stock alerts.
- Multi-product order creation with server-calculated prices and totals.
- Conditional stock deduction, cancellation restoration, and retained order history.
- Dashboard statistics, recent orders, and low-stock product summaries.
- Responsive React interface with protected routes and loading, error, and empty states.

## Technology

- **Frontend:** React, Vite, JavaScript, Tailwind CSS v4, React Router DOM, Axios, Lucide React.
- **Backend:** Node.js, Express 5, JavaScript ES modules, Mongoose.
- **Database:** MongoDB.
- **Authentication:** JWT and bcryptjs.

Use Node.js 20.19 or newer (or 22.12 or newer) and npm. The current Vite version requires a recent Node.js release.

## Project structure

```text
smart-inventory/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB and JWT configuration
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── middleware/      # JWT authentication, errors, 404 handling
│   │   ├── models/          # User, Product, and Order Mongoose models
│   │   ├── routes/          # REST API routes
│   │   ├── services/        # Order stock and transaction logic
│   │   ├── app.js           # Express middleware and route registration
│   │   └── server.js        # Database connection and HTTP startup
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared auth, dashboard, product, and order UI
│   │   ├── context/         # Authentication context and hook
│   │   ├── pages/           # Login, registration, dashboard, products, orders
│   │   ├── services/        # Shared Axios client
│   │   ├── App.jsx          # Client routes
│   │   └── index.css        # Tailwind CSS v4 entry point
│   ├── .env.example
│   └── package.json
└── README.md
```

## Setup

### 1. Install requirements

Install Node.js/npm and run MongoDB locally, or prepare a MongoDB deployment/Atlas connection string.

### 2. Configure environment variables

In PowerShell, create local environment files from the examples only when they do not already exist:

```powershell
if (!(Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
if (!(Test-Path frontend\.env)) { Copy-Item frontend\.env.example frontend\.env }
```

Set these values in `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend HTTP port; the example uses `5000`. |
| `MONGODB_URI` | MongoDB connection string. The example uses a local `smart_inventory` database. |
| `JWT_SECRET` | Private signing secret of at least 32 bytes. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and put the result only in `backend/.env` or your deployment secret store. |
| `JWT_EXPIRES_IN` | JWT lifetime accepted by `jsonwebtoken`; the example uses `1d`. |

`frontend/.env` uses `VITE_API_BASE_URL` for the API root. The example value is `http://localhost:5000/api`; change it when the backend is hosted elsewhere. Only the API base URL should be exposed to the browser. Never put database credentials or the JWT signing secret in frontend variables.

The root `.gitignore` excludes `.env` files and `node_modules`, while allowing `.env.example` files. Keep real credentials out of source control.

### 3. Install dependencies

Run these commands from the project root:

```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 4. Start the application

Open two terminals at the project root.

Backend:

```powershell
npm --prefix backend run dev
```

Frontend:

```powershell
npm --prefix frontend run dev
```

Vite prints the local frontend URL (normally `http://localhost:5173`). The backend uses `PORT` from `backend/.env` (normally port `5000`). The backend waits for a successful MongoDB connection before accepting requests; `GET /api/health` reports database readiness.

Production/quality commands:

```powershell
npm --prefix backend start
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend run preview
```

## Data model and relationships

- **User:** account name, unique email, and a bcrypt password hash (not returned by user APIs).
- **Product:** owned by a user through `createdBy`; stores product details, price, quantity, and low-stock threshold.
- **Order:** owned by a user through `user`; contains references to products plus product name, SKU, unit price, and subtotal snapshots. Snapshots preserve the order history if product details later change.

Products and orders are isolated by the authenticated user. Orders retain their history and cannot be deleted through the API.

## Authentication

Register with `POST /api/auth/register`, then sign in with `POST /api/auth/login`. Login returns a JWT and safe user profile. The frontend stores the JWT in local storage, sends it as `Authorization: Bearer <token>` through the shared Axios client, and validates the session with `GET /api/auth/me` on startup. A `401` clears the local session and protected routes send the user to `/login`.

## API summary

All endpoints below are rooted at `/api`. Except for health, registration, and login, endpoints require a valid Bearer token.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service and MongoDB readiness. |
| `POST` | `/auth/register` | Register with `{ name, email, password }`. |
| `POST` | `/auth/login` | Authenticate and receive `{ token, user }`. |
| `GET` | `/auth/me` | Return the authenticated user profile. |
| `GET` | `/dashboard/stats` | Return user-scoped statistics, five recent orders, and up to five low-stock products. |
| `POST` | `/products` | Create a product. |
| `GET` | `/products?search=...&category=...` | List/search/filter the authenticated user's products. |
| `GET` | `/products/low-stock` | List products at or below their low-stock threshold. |
| `GET` | `/products/:id` | Get one owned product. |
| `PUT` | `/products/:id` | Update allowed product fields. |
| `PATCH` | `/products/:id/stock` | Set the absolute stock total with `{ quantity }`. |
| `DELETE` | `/products/:id` | Delete an unreferenced product; returns `409` if an order references it. |
| `POST` | `/orders` | Create an order with `{ items: [{ productId, quantity }] }`. |
| `GET` | `/orders?status=pending` | List orders, optionally filtered by `pending`, `processing`, `completed`, or `cancelled`. |
| `GET` | `/orders/:id` | Get one owned order and its item snapshots. |
| `PATCH` | `/orders/:id/status` | Change status with `{ status }`. |
| `DELETE` | `/orders/:id` | Disabled; returns `405` to retain order history. |

Order status transitions are `pending → processing` or `cancelled`, and `processing → completed` or `cancelled`. Completed/cancelled orders cannot be reactivated. The server calculates prices and totals; clients submit product IDs and quantities only.

## Inventory consistency

Order creation checks ownership and available stock, then deducts stock. Cancellation restores stock on the backend once; the frontend never adjusts inventory for orders. The order service uses MongoDB transactions when the deployment supports them and conditional stock updates with compensation otherwise. MongoDB transactions require a replica set or sharded deployment; a standalone local MongoDB server uses the fallback strategy.

Dashboard sales include completed orders only. Inventory value is calculated from current product price multiplied by current quantity.

## Limitations and deployment notes

- Product and order listing APIs currently return all matching records; pagination is not implemented.
- The backend currently enables permissive CORS for development. Restrict allowed origins before exposing a production deployment.
- The repository does not currently define a formal automated test script or browser E2E suite; run the documented lint/build checks and test API workflows against a disposable database before submission.
- The local transaction path depends on MongoDB topology. Verify replica-set transaction behavior separately if deploying to a replica set.
