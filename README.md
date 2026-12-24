# KaruKotha — Backend

**Every Craft Has a Story.**

KaruKotha is a handmade crafts marketplace focused on showcasing traditional Bangladeshi craftsmanship. This repository contains the REST API and backend services.

## Overview

The backend manages authentication, users, product catalogs, categories, orders, payments, and administrative operations.

## Tech Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- Zod
- JWT Authentication
- Google OAuth
- Cloudinary
- Stripe
- Helmet
- CORS

## Features

### Authentication & Authorization
- Customer, Seller, and Admin roles
- User registration and login
- JWT-based authentication
- Protected API routes
- Role-based authorization
- Google OAuth integration

### Categories
- Retrieve product categories
- Category details
- Category-based product organization

### Products
- Create and manage products
- Product image uploads through Cloudinary
- Product search and filtering
- Price range filtering
- Pagination and sorting
- Product details

### Orders
- Create customer orders
- Retrieve order information
- Manage order status
- Order ownership validation

### Payments
- Stripe Checkout Session creation
- Payment verification through Stripe webhooks
- Payment status management
- Idempotent payment processing
- Atomic stock deduction to prevent overselling

### Administration
- Admin-protected operations
- Manage users and marketplace data

## Project Structure

```text
src/
├── config/
├── generated/
├── middleware/
├── modules/
│   ├── auth/
│   ├── category/
│   ├── product/
│   ├── order/
│   ├── payment/
│   └── admin/
├── routes/
├── utils/
├── app.ts
└── server.ts

prisma/
├── migrations/
├── schema/
└── seed.ts
```

## Environment Variables

Create a `.env` file in the project root.

```env
PORT=5000
NODE_ENV=development

DATABASE_URL=
DIRECT_URL=

JWT_SECRET=
JWT_EXPIRES_IN=

FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

Never commit `.env` or expose secret credentials.

## Installation

```bash
git clone <backend-repository-url>
cd karuKotha-server
npm install
```

## Database Setup

Generate Prisma Client:

```bash
npx prisma generate
```

Run migrations:

```bash
npx prisma migrate dev
```

Seed the database:

```bash
npm run db:seed
```

## Run Locally

```bash
npm run dev
```

Backend API:

`http://localhost:5000/api`

Health Check:

`http://localhost:5000/api/health`

## API Modules

| Module | Base Endpoint |
|---|---|
| Authentication | `/api/auth` |
| Categories | `/api/categories` |
| Products | `/api/products` |
| Orders | `/api/orders` |
| Payments | `/api/payments` |
| Administration | `/api/admin` |

## Payment Integration

Stripe Checkout handles customer payments. Stripe webhooks notify the backend about payment events. The backend verifies payment status and processes order confirmation and stock updates.

## Frontend

Frontend Repository: <frontend-repository-url>

---

**KaruKotha — Celebrating Handmade Heritage.**