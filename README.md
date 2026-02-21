# Queen Kitchen Platform

A comprehensive cloud kitchen platform compatible with web browsers and mobile devices (Android & iOS).

## Project Structure

```
queen-kitchen/
├── backend/           # Express.js Node backend
├── web/              # React web application
├── mobile/           # React Native mobile application
└── README.md
```

## Features

### Admin Users
- Add, edit, and remove users and their kitchens
- Activate/deactivate users and kitchens
- Add/remove menu items
- Add bank account information
- Verify seller bank accounts

### Kitchen Providers/Sellers
- Add bank account information
- Create and manage kitchen
- Setup menu and prices
- Start/stop kitchen service

### Buyers
- Add items from multiple kitchens to cart
- Checkout process with address and contact
- Payment processing

### System Behavior
- 10% commission deducted from orders (goes to admin)
- 90% of payment goes to sellers
- Verified bank account required to activate kitchen

## Technology Stack

- **Backend**: Node.js, Express, TypeScript, PostgreSQL
- **Web**: React, TypeScript, React Router
- **Mobile**: React Native (Expo), TypeScript
- **Authentication**: JWT
- **Payments**: Stripe

## Getting Started

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Update .env with your database and Stripe credentials
npm run dev
```

### Web Setup

```bash
cd web
npm install
npm start
```

### Mobile Setup

```bash
cd mobile
npm install
npm start
```

## Environment Variables

See `.env.example` files in each directory for required environment variables.

## API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Admin Routes (requires admin role)
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:userId/status` - Update user status
- `GET /api/admin/kitchens` - Get all kitchens
- `PATCH /api/admin/kitchens/:kitchenId/status` - Activate/deactivate kitchen
- `GET /api/admin/bank-accounts` - Get all bank accounts
- `PATCH /api/admin/bank-accounts/:accountId/verify` - Verify bank account

### Seller Routes (requires seller role)
- `POST /api/seller/kitchens` - Create kitchen
- `GET /api/seller/kitchens` - Get seller's kitchens
- `PATCH /api/seller/kitchens/:kitchenId` - Update kitchen
- `POST /api/seller/menu-items` - Add menu item
- `GET /api/seller/menu-items/:kitchenId` - Get menu items
- `PATCH /api/seller/menu-items/:itemId` - Update menu item
- `POST /api/seller/bank-account` - Add bank account
- `GET /api/seller/bank-account` - Get bank account

### Buyer Routes (requires buyer role)
- `GET /api/buyer/kitchens` - Get available kitchens
- `GET /api/buyer/kitchens/:kitchenId/menu` - Get kitchen menu
- `POST /api/buyer/orders` - Create order
- `GET /api/buyer/orders` - Get buyer's orders
- `GET /api/buyer/orders/:orderId` - Get order details
- `POST /api/buyer/orders/:orderId/pay` - Process payment

## Database Schema

The application uses PostgreSQL with the following main tables:
- `users` - User accounts
- `kitchens` - Kitchen information
- `menu_items` - Menu items for kitchens
- `orders` - Customer orders
- `order_items` - Line items in orders
- `payments` - Payment information
- `bank_accounts` - Bank account details
- `admin_commissions` - Commission tracking

## License

ISC
