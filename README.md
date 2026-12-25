# KaruKotha — Backend

**Every Craft Has a Story.**

REST API for KaruKotha, a handmade crafts marketplace connecting customers with Bangladeshi artisans.

## Live Links

- **Frontend:** https://karu-kotha-client.vercel.app
- **Backend API:** https://karukotha-server.onrender.com/api
- **Health Check:** https://karukotha-server.onrender.com/api/health
- **Backend Repository:** https://github.com/nishatjahan62/karuKotha-Server
- **Frontend Repository:** https://github.com/nishatjahan62/karuKotha-Client

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js 5
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma 7
- **Authentication:** JWT, Google OAuth
- **Password Hashing:** bcryptjs
- **Validation:** Zod
- **Image Storage:** Cloudinary
- **File Upload:** Multer
- **Payment Gateway:** Stripe
- **Security:** Helmet, CORS
- **Environment Configuration:** dotenv

### Development Tools

- TypeScript
- tsx
- ESLint
- Prettier

## Features

- Email/password and Google authentication
- JWT-based authentication and role-based authorization
- Admin, Seller, and Customer roles
- Product and category management
- Product image uploads with Cloudinary
- Server-side search, filtering, sorting, and pagination
- Shopping cart and checkout
- Stripe payment integration and webhook handling
- Order creation, history, and status management
- Admin dashboard and platform management
- Input validation and centralized error handling

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL
- Cloudinary account
- Stripe account
- Google OAuth credentials (optional)

### Installation

```bash
git clone https://github.com/nishatjahan62/karuKotha-Server.git

cd karuKotha-Server

npm install
```

### Environment Setup

Create your `.env` file by following `.env.example`:

```bash
cp .env.example .env
```

Configure the required credentials and environment variables.

**Note:** Never commit your actual `.env` file or expose sensitive credentials.

### Database Setup

```bash
npm run prisma:generate
npm run db:migrate
npm run db:seed
```

### Run Development Server

```bash
npm run dev
```

API: `http://localhost:5000/api`

### Production Build

```bash
npm run build
npm run start
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build the application |
| `npm run start` | Start production server |
| `npm run typecheck` | TypeScript type checking |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run db:migrate` | Run database migrations |
| `npm run db:deploy` | Deploy database migrations |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:seed` | Seed initial data |

## Project Structure

```text
prisma/
├── migrations/
├── schema/
└── seed.ts

src/
├── config/
├── constants/
├── errors/
├── lib/
├── middleware/
├── modules/
│   ├── admin/
│   ├── auth/
│   ├── cart/
│   ├── category/
│   ├── order/
│   ├── payment/
│   └── product/
├── routes/
├── utils/
├── app.ts
└── server.ts
```

## API Endpoints

**Base URL:** `/api`

| Module | Endpoints |
|---|---|
| Auth | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/google` |
| Admin | `/admin/*` |
| Categories | `/categories`, `/categories/:id` |
| Products | `/products`, `/products/:id` |
| Cart | `/cart`, `/cart/items` |
| Orders | `/orders`, `/orders/my-orders`, `/orders/:id` |
| Payments | `/payments/checkout`, `/payments/orders/:orderId` |

Protected endpoints require JWT authentication and role-based authorization.

## Database

PostgreSQL with Prisma ORM.

Main models include:

- User
- Account
- AuthCode
- OAuthLinkTicket
- Category
- Product
- Cart
- CartItem
- Order
- OrderItem
- Payment

## Deployment

The backend is deployed on Render.

- **Production API:** https://karukotha-server.onrender.com/api
- Configure environment variables in the hosting provider.
- Apply production database migrations.
- Configure Stripe webhooks, Cloudinary, Google OAuth, and frontend CORS settings.

## Related Project

- **Frontend Repository:** https://github.com/nishatjahan62/karuKotha-Client
- **Live Application:** https://karu-kotha-client.vercel.app

---

**KaruKotha — Every Craft Has a Story.**