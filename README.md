## AI SAAS VTON – Setup Guide

This repository contains a full-stack Virtual Try-On application:
- Backend: Node.js/Express, MongoDB, Stripe, Google Vertex AI (Gemini 1.5 Flash)
- Frontend: React (Vite), Stripe Elements

Follow the steps below to run locally.

### 1) Prerequisites
- Node.js 18+ and npm
- MongoDB (local or hosted)
- Stripe account (for subscriptions/top-ups)
- Google Cloud project with Vertex AI enabled
- Service Account with Vertex AI permissions; download JSON key

### 2) Environment files
Create `.env` files for backend and frontend using the templates below.

Backend `.env` (create at `backend/.env`):

```env
# Server
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:5173
FRONTEND_BASE_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://127.0.0.1:27017/vton

# Auth
JWT_SECRET=change-this-in-production
JWT_EXPIRES_IN=7d

# Rate limiting
ENABLE_RATE_LIMITERS=true
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100

# Stripe
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
# Subscription price IDs
STRIPE_PRICE_ID_BASIC=price_xxx
STRIPE_PRICE_ID_PRO=price_xxx
STRIPE_PRICE_ID_PRO_PLUS=price_xxx
# (Optional) top-up price IDs
STRIPE_PRICE_ID_TOPUP_SMALL=price_xxx
STRIPE_PRICE_ID_TOPUP_LARGE=price_xxx

# Email (Ethereal fallback used in dev if unset)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="VTON <no-reply@example.com>"

# Google Vertex AI (Gemini 1.5 Flash)
GOOGLE_APPLICATION_CREDENTIALS=backend/image-dress-converter-xxxx.json
GCP_PROJECT_ID=your-gcp-project-id
GCP_LOCATION=us-central1
VERTEX_GEMINI_MODEL=gemini-1.5-flash-002

# Storage
STORAGE_PROVIDER=local
UPLOADS_DIR=backend/uploads
# Optional Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Admin defaults
ADMIN_DEFAULT_OWNER_ID=admin-001
```

Frontend `.env` (create at `frontend/.env`):

```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

Notes:
- The repository `.gitignore` ignores real `.env` files and the service account JSON. Do not commit secrets.
- If you cannot place the JSON file at the default path, set `GOOGLE_APPLICATION_CREDENTIALS` to your file’s location.

### 3) Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 4) Run the apps (development)

```bash
# Backend (from backend/)
npm run dev  # or: npm start

# Frontend (from frontend/)
npm run dev
```

Backend will start on `http://localhost:5000`, frontend on `http://localhost:5173` by default.

### 5) Stripe webhooks (required for subscription lifecycle)
1. Install the Stripe CLI and login:
   ```bash
   stripe login
   ```
2. Forward webhooks to your local backend:
   ```bash
   stripe listen --forward-to http://localhost:5000/api/webhooks/stripe
   ```
3. Copy the signing secret from the Stripe CLI output and set `STRIPE_WEBHOOK_SECRET` in `backend/.env`.

Ensure your price IDs in the backend `.env` match the products/prices created in your Stripe Dashboard.

### 6) Vertex AI setup
- Enable Vertex AI API in your GCP project.
- Create a Service Account with Vertex AI permissions and download the JSON key.
- Save the key file (e.g., `backend/image-dress-converter-xxxx.json`) and set `GOOGLE_APPLICATION_CREDENTIALS` to that path.
- Keep `GCP_PROJECT_ID`, `GCP_LOCATION`, and `VERTEX_GEMINI_MODEL` configured.

### 7) Common troubleshooting
- CORS/image blocks: confirm `CORS_ORIGIN` matches your frontend origin.
- Payment sheet not opening: ensure frontend wraps payment forms in `<Elements>` and uses `client_secret` from backend.
- “Stripe price not configured”: verify `STRIPE_PRICE_ID_*` values exist in backend `.env` and match Stripe Dashboard.
- Basic plan library: defaults are visible to all; create/edit is gated by plan.

### 8) Production notes
- Use strong `JWT_SECRET` and secure SMTP creds.
- Serve behind HTTPS and configure Stripe webhooks to your public URL.
- Store uploads in a persistent bucket/service in production.


