# 🚀 AI Suit Visualization Platform - Deployment Guide

## Overview

This guide covers the complete deployment process for the AI Suit Visualization Platform backend - a production-ready SAAS application built according to the PRD specifications.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Stripe Payment Setup](#stripe-payment-setup)
5. [AI Services Configuration](#ai-services-configuration)
6. [Email Service Setup](#email-service-setup)
7. [Local Development](#local-development)
8. [Production Deployment](#production-deployment)
9. [Testing](#testing)
10. [Monitoring & Maintenance](#monitoring--maintenance)

---

## Prerequisites

### Required Software
- **Node.js**: v18.0.0 or higher
- **MongoDB**: v6.0 or higher (or MongoDB Atlas account)
- **npm** or **yarn**: Latest version

### Required Accounts
- **Stripe**: For payment processing ([stripe.com](https://stripe.com))
- **Replicate**: For AI image generation ([replicate.com](https://replicate.com))
- **Email Service**: Gmail/SendGrid/AWS SES for emails
- **MongoDB Atlas** (recommended for production)

---

## Environment Setup

### 1. Clone and Install

```bash
cd backend
npm install
```

### 2. Create Environment File

Copy the example environment file:

```bash
cp .env.example .env
```

### 3. Configure Environment Variables

Edit `.env` with your actual credentials. **Critical variables:**

```env
# Database
MONGODB_URI=mongodb://localhost:27017/ai-suit-platform

# JWT Secret (generate a strong random string)
JWT_SECRET=your-super-secret-jwt-key

# Stripe Keys
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Replicate API
REPLICATE_API_TOKEN=r8_...

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

---

## Database Configuration

### MongoDB Atlas (Recommended for Production)

1. **Create Cluster**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Create a free M0 cluster
   - Choose a region closest to your users

2. **Configure Network Access**
   - Add your IP address
   - For production, add your server's IP

3. **Create Database User**
   - Username: `ai-suit-admin`
   - Password: Generate a strong password
   - Role: `readWrite` on your database

4. **Get Connection String**
   ```
   mongodb+srv://ai-suit-admin:<password>@cluster.mongodb.net/ai-suit-platform?retryWrites=true&w=majority
   ```

5. **Update .env**
   ```env
   MONGODB_URI=mongodb+srv://ai-suit-admin:PASSWORD@cluster.mongodb.net/ai-suit-platform
   ```

### Local MongoDB (Development)

```bash
# Install MongoDB locally
# macOS
brew install mongodb-community

# Ubuntu
sudo apt-get install mongodb

# Start MongoDB
mongod --dbpath /path/to/data/directory

# Update .env
MONGODB_URI=mongodb://localhost:27017/ai-suit-platform
```

---

## Stripe Payment Setup

### 1. Create Stripe Account
- Sign up at [stripe.com](https://stripe.com)
- Complete business verification

### 2. Get API Keys
- Go to Developers → API Keys
- Copy **Secret Key** (starts with `sk_test_` or `sk_live_`)
- Copy **Publishable Key** (for frontend)

### 3. Create Products and Prices

#### Create Subscription Plans

```bash
# Basic Plan (₹299/month)
stripe prices create \
  --unit-amount 29900 \
  --currency inr \
  --recurring="interval=month" \
  --product-data="name=Basic Plan"

# Pro Plan (₹699/month)
stripe prices create \
  --unit-amount 69900 \
  --currency inr \
  --recurring="interval=month" \
  --product-data="name=Pro Plan"

# Pro Plus Plan (₹1199/month)
stripe prices create \
  --unit-amount 119900 \
  --currency inr \
  --recurring="interval=month" \
  --product-data="name=Pro Plus Plan"
```

#### Create Top-up Credit Packages

```bash
# 50 Credits (₹250)
stripe prices create \
  --unit-amount 25000 \
  --currency inr \
  --product-data="name=50 Credits Top-up"

# 100 Credits (₹400)
stripe prices create \
  --unit-amount 40000 \
  --currency inr \
  --product-data="name=100 Credits Top-up"
```

### 4. Configure Webhooks

1. Go to Developers → Webhooks
2. Click "Add endpoint"
3. Endpoint URL: `https://yourdomain.com/api/webhooks/stripe`
4. Select events to listen for:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
   - `invoice.finalized`
5. Copy **Signing Secret** (starts with `whsec_`)

### 5. Update .env with Price IDs

```env
STRIPE_SECRET_KEY=sk_test_YOUR_KEY
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET

STRIPE_BASIC_PRICE_ID=price_xxxxx
STRIPE_PRO_PRICE_ID=price_xxxxx
STRIPE_PRO_PLUS_PRICE_ID=price_xxxxx
STRIPE_TOPUP_50_PRICE_ID=price_xxxxx
STRIPE_TOPUP_100_PRICE_ID=price_xxxxx
```

---

## AI Services Configuration

### Replicate Setup (Primary AI Service)

1. **Create Account**
   - Go to [replicate.com](https://replicate.com)
   - Sign up and verify email

2. **Get API Token**
   - Go to Account → API Tokens
   - Create new token
   - Copy token (starts with `r8_`)

3. **Update .env**
   ```env
   REPLICATE_API_TOKEN=r8_YOUR_TOKEN
   ```

### Models Used
- **VTON (Virtual Try-On)**: `cuuupid/idm-vton`
- **Custom Garment Generation**: `stability-ai/sdxl`

---

## Email Service Setup

### Option 1: Gmail (Development)

1. **Enable 2-Factor Authentication**
   - Go to Google Account settings
   - Enable 2FA

2. **Generate App Password**
   - Go to Security → App passwords
   - Generate password for "Mail"
   - Copy 16-character password

3. **Update .env**
   ```env
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_SECURE=false
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-16-char-app-password
   EMAIL_FROM="AI Suit Platform <your-email@gmail.com>"
   ```

### Option 2: SendGrid (Production Recommended)

1. **Create Account**
   - Go to [sendgrid.com](https://sendgrid.com)
   - Create free account (100 emails/day)

2. **Create API Key**
   - Go to Settings → API Keys
   - Create key with "Mail Send" permissions

3. **Update .env**
   ```env
   EMAIL_HOST=smtp.sendgrid.net
   EMAIL_PORT=587
   EMAIL_USER=apikey
   EMAIL_PASSWORD=SG.YOUR_API_KEY
   EMAIL_FROM="AI Suit Platform <noreply@yourdomain.com>"
   ```

---

## Local Development

### Start Development Server

```bash
npm run dev
```

Server will start on `http://localhost:5000`

### Test Endpoints

```bash
# Health check
curl http://localhost:5000/health

# API info
curl http://localhost:5000/api

# Test signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "business_name": "Test Tailors",
    "email": "test@example.com",
    "password": "test1234",
    "phone": "+919876543210",
    "plan_type": "Basic"
  }'
```

### Seed Database

```bash
npm run seed
```

This creates:
- Admin account
- Test users for each plan
- Sample products, fabrics, styles
- Default admin content

**Test Accounts:**
- Admin: `admin@aitryon.com` / `Admin@123456`
- Basic: `rajesh@kumartailors.com` / `Demo@123456`
- Pro: `priya@elegantfashion.com` / `Demo@123456`
- Pro Plus: `arjun@royalsuits.com` / `Demo@123456`

---

## Production Deployment

### Option 1: Deploy to Heroku

```bash
# Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Login
heroku login

# Create app
heroku create ai-suit-backend

# Add MongoDB addon
heroku addons:create mongodb:sandbox

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret
heroku config:set STRIPE_SECRET_KEY=sk_live_...
# ... set all other variables

# Deploy
git push heroku main

# Scale dynos
heroku ps:scale web=1
```

### Option 2: Deploy to DigitalOcean/AWS

1. **Create Droplet/EC2 Instance**
   - Ubuntu 22.04 LTS
   - Minimum 2GB RAM
   - Install Node.js and MongoDB

2. **Clone Repository**
   ```bash
   git clone <your-repo>
   cd backend
   npm install --production
   ```

3. **Configure PM2 for Process Management**
   ```bash
   npm install -g pm2
   pm2 start server.js --name ai-suit-backend
   pm2 startup
   pm2 save
   ```

4. **Setup Nginx Reverse Proxy**
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location / {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

5. **Setup SSL with Let's Encrypt**
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```

### Option 3: Deploy to Vercel (Serverless)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Add `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "server.js"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

---

## Testing

### Manual Testing

Use Postman or similar:
1. Import `postman-doc.json` (if available)
2. Test authentication flow
3. Test subscription creation
4. Test AI generation
5. Test webhook handling

### Automated Testing

```bash
npm test
```

### Test Webhook Locally

Use Stripe CLI:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:5000/api/webhooks/stripe

# Trigger test events
stripe trigger payment_intent.succeeded
stripe trigger customer.subscription.created
```

---

## Monitoring & Maintenance

### Health Checks

```bash
# Check server health
curl https://yourdomain.com/health

# Response should be:
{
  "status": "OK",
  "message": "Server is running",
  "timestamp": "2025-01-06T..."
}
```

### Logs

```bash
# View PM2 logs
pm2 logs ai-suit-backend

# View last 100 lines
pm2 logs --lines 100

# Clear logs
pm2 flush
```

### Database Backups

```bash
# Manual backup
mongodump --uri="mongodb://..." --out=./backups/$(date +%Y%m%d)

# Automated daily backups (crontab)
0 0 * * * mongodump --uri="..." --out=/backups/$(date +\%Y\%m\%d)
```

### Monitoring Tools (Optional)

- **Sentry**: Error tracking
- **New Relic**: APM
- **LogRocket**: Session replay
- **UptimeRobot**: Uptime monitoring

---

## Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secret (min 64 characters)
- [ ] Enable HTTPS in production
- [ ] Configure CORS for your frontend domain only
- [ ] Set proper rate limits
- [ ] Enable Stripe webhook signature verification
- [ ] Use environment variables (never commit secrets)
- [ ] Enable MongoDB authentication
- [ ] Set up firewall rules
- [ ] Regular security updates (`npm audit fix`)

---

## Troubleshooting

### Server won't start
- Check MongoDB connection
- Verify environment variables
- Check port availability

### Stripe webhooks not working
- Verify webhook secret
- Check endpoint URL
- Test with Stripe CLI

### AI generation fails
- Verify Replicate API token
- Check API quota limits
- Review model availability

### Emails not sending
- Verify SMTP credentials
- Check firewall/port blocking
- Test with simple email first

---

## Support

For issues and questions:
- Review the [PRD](../PRD.md)
- Check [API Documentation](./API_INTEGRATION_GUIDE.md)
- Review [Test Accounts](./TEST_ACCOUNTS.md)

---

## Version History

- **v1.0.0** (2025-01-06): Initial production release
  - Stripe payment integration
  - Replicate AI integration
  - Email notifications
  - Multi-tenant architecture
  - Rate limiting
  - Comprehensive validation

---

**Built with ❤️ for the AI Suit Visualization Platform**
