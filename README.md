# OrderFlow - Restaurant Order Management System

A modern restaurant order tracking application built with FastAPI (Python) and React (TypeScript).

## Features

- **Google SSO Authentication** - Secure login for both customers and admin
- **Customer Order Page** - Browse menu, add to cart, place orders
- **Admin Dashboard** - Track active orders, manage menu items
- **Real-time Updates** - Auto-refresh for order status
- **Per-item Status** - Track individual item completion (Pending → Completed)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | FastAPI, SQLAlchemy, Alembic |
| Auth | Google OAuth 2.0, JWT |
| Database | PostgreSQL |
| Frontend | React 18, Vite, TypeScript |
| State Management | TanStack Query |
| Hosting | Railway (API + DB), Vercel (Frontend) |

## Project Structure

```
restaurant-app/
├── backend/           # FastAPI backend
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   └── utils/
│   ├── requirements.txt
│   └── Procfile
│
└── frontend/          # React frontend
    ├── src/
    │   ├── pages/
    │   ├── context/
    │   ├── services/
    │   └── App.tsx
    ├── package.json
    └── vercel.json
```

## Local Development

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 14+
- Google Cloud Console project with OAuth 2.0 credentials

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create `.env` file:
   ```env
   DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/restaurant
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   JWT_SECRET=your-super-secret-jwt-key
   FRONTEND_URL=http://localhost:5173
   BACKEND_URL=http://localhost:8000
   ADMIN_EMAILS=youremail@gmail.com
   ```

5. Run the server:
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file:
   ```env
   VITE_API_URL=http://localhost:8000
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Go to Credentials → Create Credentials → OAuth 2.0 Client IDs
5. Configure consent screen
6. Add authorized redirect URIs:
   - `http://localhost:8000/auth/callback` (development)
   - `https://your-api.railway.app/auth/callback` (production)
7. Copy Client ID and Client Secret to your `.env` files

## Deployment

### Railway (Backend + Database)

1. Create a new project on [Railway](https://railway.app/)

2. Add PostgreSQL service:
   - Click "New" → "Database" → "PostgreSQL"

3. Deploy backend:
   - Click "New" → "GitHub Repo" → Select your repo
   - Set root directory to `backend`
   - Add environment variables:
     ```
     DATABASE_URL=${{Postgres.DATABASE_URL}}  (use Railway variable reference)
     GOOGLE_CLIENT_ID=your-client-id
     GOOGLE_CLIENT_SECRET=your-secret
     JWT_SECRET=your-production-secret
     FRONTEND_URL=https://your-app.vercel.app
     BACKEND_URL=https://your-api.railway.app
     ADMIN_EMAILS=admin@example.com
     ```
   - Note: Change `postgresql://` to `postgresql+asyncpg://` in DATABASE_URL

4. Get your API URL from Railway dashboard

### Vercel (Frontend)

1. Import project on [Vercel](https://vercel.com/)
2. Set root directory to `frontend`
3. Add environment variables:
   ```
   VITE_API_URL=https://your-api.railway.app
   VITE_GOOGLE_CLIENT_ID=your-client-id
   ```
4. Deploy!

### Post-Deployment

1. Update Google OAuth authorized redirect URIs with your Railway URL
2. Add your Vercel URL to Railway's FRONTEND_URL
3. Update CORS settings if needed

## API Endpoints

| Endpoint | Method | Description | Access |
|----------|--------|-------------|--------|
| `/auth/google` | GET | Initiate Google OAuth | Public |
| `/auth/callback` | GET | OAuth callback | Public |
| `/auth/me` | GET | Get current user | Auth |
| `/menu` | GET | List menu items | Public |
| `/menu` | POST | Add menu item | Admin |
| `/menu/{id}` | PUT | Edit menu item | Admin |
| `/menu/{id}` | DELETE | Delete menu item | Admin |
| `/orders` | POST | Create order | Customer |
| `/orders/my` | GET | Get user's orders | Customer |
| `/admin/orders` | GET | Get all active orders | Admin |
| `/admin/orders/{id}/items/{item_id}` | PATCH | Mark item complete | Admin |

## Admin Access

To make a user an admin, add their Google email to the `ADMIN_EMAILS` environment variable (comma-separated for multiple emails).

## License

MIT

