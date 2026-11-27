# Infinix Store API

REST API for an Infinix smartphone shop, built with Node.js, Express, and MongoDB.

## Requirements

- Node.js 20 or newer
- MongoDB Atlas, or a MongoDB replica set (checkout uses transactions)

## Local development

1. Copy `.env.example` to `.env` and configure `MONGODB_URI`, a random `JWT_SECRET` with at least 32 characters, and the frontend origin(s).
2. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create an administrator during seeding.
3. Install dependencies with `npm install`.
4. Seed the sample catalog and optional admin account with `npm run seed`.
5. Start the API with `npm run dev`.

The API listens on port `5000` by default. Liveness check:
`GET /api/v1/health/live`. Readiness check (includes MongoDB connection):
`GET /api/v1/health/ready`.
Seeded product prices, stock, and specifications are demonstration values; verify
and update them before accepting real orders.

## Deploy with Docker

Build the image from this directory:

```sh
docker build -t infinix-store-api .
```

Run the container with deployment secrets supplied by your hosting platform
(never bake `.env` into the image):

```sh
docker run --name infinix-store-api --restart unless-stopped \
  -p 5000:5000 \
  -e NODE_ENV=production \
  -e PORT=5000 \
  -e MONGODB_URI="your MongoDB Atlas connection string" \
  -e JWT_SECRET="a unique random secret of at least 32 characters" \
  -e CLIENT_ORIGINS="https://your-store.example.com" \
  -e TRUST_PROXY=1 \
  infinix-store-api
```

The image runs as the non-root `node` user and includes a readiness health check.
Configure your platform to use `/api/v1/health/ready` as its HTTP health check.
Supply `PORT` from the platform if it assigns a dynamic port, and set
`TRUST_PROXY` to the number of trusted proxies in front of the container
(leave it at `0` when the service is directly exposed).

Before deploying, configure the MongoDB Atlas network access list and a
least-privilege database user. Set `CLIENT_ORIGINS` to the exact HTTPS frontend
origins and use a unique production `JWT_SECRET`; do not commit `.env` or paste
secrets into source control. Seed verified production products explicitly—do
not assume the demonstration seed prices/specifications are accurate. Run
`npm run seed` as a one-off release task only after setting the admin credentials
as secrets.

Run `npm test` before release. The Docker health check requires a live MongoDB
connection, and order checkout requires MongoDB transactions (Atlas or a
replica set).

## API

All endpoints are under `/api/v1`. Authenticated endpoints use
`Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/products` | Public | Search/filter/sort active products |
| GET | `/products/:slug` | Public | Product details |
| POST | `/auth/register` | Public | Create a customer account |
| POST | `/auth/login` | Public | Sign in |
| GET | `/auth/me` | Customer | Get the current account |
| GET | `/cart` | Customer | View cart and current totals |
| POST | `/cart/items` | Customer | Add quantity of a product |
| PATCH | `/cart/items/:productId` | Customer | Set item quantity |
| DELETE | `/cart/items/:productId` | Customer | Remove an item |
| POST | `/orders` | Customer | Checkout the cart (cash on delivery) |
| GET | `/orders` | Customer | List the current customer's orders |
| GET | `/orders/:id` | Customer | Get an owned order |
| POST | `/orders/:id/cancel` | Customer | Cancel a pending order |
| POST | `/admin/products` | Admin | Create a product |
| PATCH | `/admin/products/:id` | Admin | Update product details or stock |
| DELETE | `/admin/products/:id` | Admin | Archive a product |
| GET | `/admin/orders` | Admin | List orders |
| PATCH | `/admin/orders/:id/status` | Admin | Advance an order status |

Product listing accepts `q`, `category`, `minPrice`, `maxPrice`, `sort`,
`page`, and `limit`. Sort values: `newest`, `price_asc`, `price_desc`, and
`name_asc`. Product categories are `smartphone` and `accessory`.

Order totals and prices are calculated from the database, never from client
submitted prices. Inventory reservation and order creation run in a MongoDB
transaction so concurrent checkouts cannot oversell stock. A standalone local
MongoDB server does not support transactions; use Atlas or configure a local
replica set.

Only cash on delivery is implemented. No online payment is marked as successful
or simulated; connect a payment provider before enabling online payments.
"# Backend_of_Ecommerce" 
