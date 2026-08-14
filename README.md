# 💰 Nuqta Wallet — Digital Wallet & Money Transfer System

A full-stack digital wallet platform where users create wallets, deposit and
withdraw funds, and transfer money to one another — built on a strict
layered backend architecture with a professional, mobile-responsive
frontend dashboard.

---

## ✨ Features

### Customer
- Sign up / log in (JWT authentication)
- Create wallets in multiple currencies (one active wallet per currency)
- Deposit and withdraw funds
- Transfer money to another user's wallet
- View full transaction history with pagination, type/status/reference filters

### Admin
- View all users and all wallets system-wide
- Freeze / unfreeze any wallet
- Controlled, auditable balance adjustments (with mandatory reason)
- View and filter every transaction in the system

### System (enforced automatically)
- Atomic transactions — a transfer either fully succeeds or fully rolls back, never partial
- Idempotency keys — prevents a retried request from double-charging
- Daily deposit / withdrawal / transfer limits (configurable, not hard-coded)
- Restricted transaction status transitions (e.g. `COMPLETED` can never become `FAILED`)
- Auto-generated, unique transaction references (`TXN-YYYYMMDD-000001`)

---

## 🏗️ Architecture

```
Client (Frontend)
      │
      ▼
API / Controller Layer      (src/api)          — request/response only
      │
      ▼
Business / Service Layer    (src/services)     — ALL business rules
      │
      ▼
Repository / Data Layer     (src/repositories)  — database queries only
      │
      ▼
Database (PostgreSQL)
```

The controller layer never makes business decisions (e.g. "is the balance
enough?"). That logic lives exclusively in the service layer, which is the
only layer allowed to call repositories.

---

## 🛠️ Tech Stack

| Layer     | Technology                                   |
|-----------|-----------------------------------------------|
| Backend   | Node.js, Express                              |
| Database  | PostgreSQL + Sequelize ORM                    |
| Auth      | JWT + bcrypt                                  |
| Frontend  | Vanilla HTML / CSS / JavaScript (no framework)|
| Testing   | Jest + Supertest (backend)                    |

---

## 📁 Project Structure

```
wallet-system/                 ← backend
├── src/
│   ├── api/
│   │   ├── controllers/       # request/response handling only
│   │   ├── routes/
│   │   ├── middlewares/       # JWT auth, role-based authorization
│   │   └── validators/        # input validation rules
│   ├── services/               # ALL business rules live here
│   ├── repositories/           # database queries only
│   ├── models/                 # Sequelize models (User, Wallet, Transaction)
│   ├── config/                 # DB connection + business-rule limits
│   └── utils/                  # error classes, reference generator
├── migrations/                 # Sequelize migrations
├── tests/
└── README.md

wallet-frontend/                ← frontend
├── index.html                  # login / signup
├── dashboard.html               # customer dashboard
├── admin.html                   # admin dashboard
├── css/style.css
└── js/
    ├── api.js                   # fetch wrapper, auth/session handling
    ├── dashboard.js
    └── admin.js
```

---

## 🚀 Setup

### 1. Backend

```bash
cd wallet-system
npm install
copy .env.example .env      # Windows  (use `cp` on Mac/Linux)
```

Open `.env` and fill in your PostgreSQL credentials:
```
DB_USER=postgres
DB_PASSWORD=your_password_here
```

Create the database (in pgAdmin or psql):
```sql
CREATE DATABASE wallet_system;
```

Run migrations and start the server:
```bash
npm run migrate
npm run dev
```

Confirm it's running: [http://localhost:5000/health](http://localhost:5000/health)

### 2. Frontend

No build step required — it's plain HTML/CSS/JS.

1. Make sure the backend is running (step 1 above; the frontend calls
   `http://localhost:5000/api`).
2. Open `wallet-frontend/index.html` directly in your browser.
3. Sign up, or log in with an existing account.

> To make an account an **Admin**, update it directly in the database
> (there's no public "become admin" endpoint, by design):
> ```sql
> UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
> ```
> Log in again afterward to receive a token with the updated role.

---

## 📡 API Reference

### Auth (`/api/auth`)
| Method | Endpoint    | Description         |
|--------|-------------|----------------------|
| POST   | `/signup`   | Create a customer account |
| POST   | `/login`    | Log in, returns a JWT     |

### Wallet (`/api/wallet`) — requires `Authorization: Bearer <token>`
| Method | Endpoint                | Description                     |
|--------|--------------------------|----------------------------------|
| POST   | `/`                      | Create a wallet (`{ currency }`) |
| GET    | `/`                      | List my wallets                  |
| GET    | `/:id`                   | View one wallet                  |
| POST   | `/:id/deposit`           | Deposit (`{ amount }`)           |
| POST   | `/:id/withdraw`          | Withdraw (`{ amount }`)          |
| POST   | `/:id/transfer`          | Transfer (`{ recipient_wallet_id, amount, description }`) |

### Transactions (`/api/transactions`)
| Method | Endpoint                         | Description                                  |
|--------|-----------------------------------|-----------------------------------------------|
| GET    | `/wallet/:walletId`               | History for one wallet, with filters + pagination |
| GET    | `/:id`                            | View a single transaction's details          |

Filters supported on history: `page`, `limit`, `type`, `status`,
`startDate`, `endDate`, `minAmount`, `maxAmount`, `reference`.

### Admin (`/api/admin`) — requires an ADMIN-role token
| Method | Endpoint                             | Description                        |
|--------|----------------------------------------|-------------------------------------|
| GET    | `/users`                               | List all users                     |
| GET    | `/wallets`                             | List all wallets (`?status=` filter)|
| GET    | `/transactions`                        | List all transactions (`?type=`, `?status=`) |
| POST   | `/wallets/:id/freeze`                  | Freeze a wallet                    |
| POST   | `/wallets/:id/unfreeze`                | Unfreeze a wallet                  |
| POST   | `/wallets/:id/adjust-balance`          | Adjust balance (`{ amount, reason }`) |

---

## 🔒 Business Rules Enforced

- Balances stored as `DECIMAL(15,2)` — never floats — to avoid rounding errors
- One active wallet per user per currency (partial unique DB index)
- Frozen wallets reject deposit / withdrawal / transfer
- Transfers validate: sender exists, receiver exists, not self-transfer, both
  wallets active, matching currency, single/daily limits, sufficient balance —
  all inside one atomic database transaction
- Idempotency keys prevent duplicate transaction processing on retried requests
- Admin balance adjustments always require a reason and always produce an
  auditable transaction record — never a raw balance overwrite

---

## 📸 Screenshots

![Admin panel](adminpanel.png)
 ![Login Page](login.png)
  ![Customer Dashboard](customerdashboard.png)
---

## 👩‍💻 Author

Built by Kashaf — BS IT student, web developer .