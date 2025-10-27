# Vercel Deployment Setup Guide

## Frontend Deployment (Vercel)

### Step 1: Set Environment Variables in Vercel

Go to your Vercel project settings and add this environment variable:

**Variable Name:** `VITE_API_URL`
**Value:** (get your Railway backend URL from the next step)

Example:
```
VITE_API_URL=https://your-railway-backend-url.railway.app
```

## Backend Deployment (Railway)

Your backend is already deployed on Railway. Here's how to get the URL:

### Step 1: Get Your Railway Backend URL

1. Go to https://railway.app/dashboard
2. Click on your **Voice AI** project
3. Click on the **backend** service
4. Go to **Settings** tab
5. Look for **Public URL** - this is your backend URL
   - Format: `https://voiceai-production.up.railway.app` (or similar)

### Step 2: Configure Vercel with Railway Backend URL

1. Go to Vercel project settings: https://vercel.com/dashboard
2. Click your project (voiceai-rust)
3. Go to **Settings** → **Environment Variables**
4. Add:
   - **Name:** `VITE_API_URL`
   - **Value:** (Your Railway backend public URL, e.g., `https://voiceai-production.up.railway.app`)
   - **Environments:** Select all (Production, Preview, Development)

### Step 3: Redeploy on Vercel

1. Go to **Deployments** tab
2. Click the three dots (**...**) on the latest deployment
3. Click **Redeploy**
4. Confirm the redeploy

## Testing

After deployment:
1. Visit your Vercel frontend URL
2. Open browser console (F12 → Console tab)
3. You should see no errors about `localhost:3001`
4. Try logging in to verify the API connection works

## CORS Whitelist

Your backend now allows requests from:
- `http://localhost:5173` (local development)
- `http://localhost:3000` (alternative local port)
- `https://voiceai-rust.vercel.app` (production)
- Any `*.vercel.app` URL (staging deployments)

If you deploy to a different URL, update the backend's CORS configuration in `server/index.js`.
