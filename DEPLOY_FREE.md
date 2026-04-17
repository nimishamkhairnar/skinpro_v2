# FREE Hosting Setup - Step by Step

Complete free deployment in 20 minutes. **No credit card needed.**

---

## Prerequisites (5 mins)

1. **Create GitHub account** (FREE)
   - Go to https://github.com
   - Sign up (takes 2 mins)

2. **Create Vercel account** (FREE)
   - Go to https://vercel.com
   - Click "Sign Up" → "Continue with GitHub"

3. **Create Railway account** (FREE)
   - Go to https://railway.app
   - Click "Login" → "GitHub"

---

## Step 1: Push Code to GitHub (5 mins)

### 1a. Create repository on GitHub
1. Go to https://github.com/new
2. Name: `skinpro` (or anything)
3. Description: "AI Skin Analysis App"
4. Click "Create repository"

### 1b. Push your code
```powershell
cd "E:\project1L\skinpro\project1"

# Configure git
git config --global user.email "your@email.com"
git config --global user.name "Your Name"

# Add all files
git add .

# Commit
git commit -m "Initial commit: SkinPro AI app"

# Add remote (replace YOUR_USERNAME and skinpro)
git remote add origin https://github.com/YOUR_USERNAME/skinpro.git

# Push to GitHub
git branch -M main
git push -u origin main
```

✅ Your code is now on GitHub

---

## Step 2: Deploy Frontend to Vercel (3 mins)

### Method A: Super Easy (Recommended)

1. Go to https://vercel.com/new
2. Click "Import Git Repository"
3. Paste your GitHub repo URL: `https://github.com/YOUR_USERNAME/skinpro`
4. **Root Directory**: `project1` (important!)
5. Click "Deploy"
6. Wait 2-3 minutes ✅

### Method B: Via GitHub (Auto-Deploy)

1. Go to https://vercel.com/new
2. Find your GitHub repo in the list
3. Click "Import"
4. Click "Deploy"
5. Done! ✅

✅ **Your frontend is live!** You'll get a URL like: `https://skinpro-xyz.vercel.app`

---

## Step 3: Deploy Backend to Railway (5 mins)

1. Go to https://railway.app/new
2. Click "Deploy from GitHub repo"
3. Select your `skinpro` repository
4. Click "Deploy"
5. Railway will auto-detect it's Python
6. Wait 2-3 minutes ✅

✅ **Your backend is live!** Railway gives you a URL like: `https://skinpro-prod-anything.railway.app`

---

## Step 4: Connect Frontend to Backend (2 mins)

Now update your app to use the Railway backend URL:

### Edit `project1/components/prediction-section.tsx`

Find this line (around line 95):
```typescript
const res = await fetch("/api/predict", {
```

Change it to:
```typescript
const res = await fetch("https://your-railway-url/predict", {
```

Replace `your-railway-url` with your actual Railway URL.

### Redeploy Frontend
```powershell
cd "E:\project1L\skinpro\project1"
git add .
git commit -m "Update API endpoint"
git push
```

✅ Vercel auto-redeploys when you push!

---

## ✅ Done! Your App is Live

**Frontend**: `https://skinpro-xyz.vercel.app`  
**Backend**: `https://skinpro-prod-anything.railway.app`

---

## 📊 Free Limits

| Service | Free Tier |
|---------|-----------|
| **Vercel** | Unlimited storage, bandwidth, deploys |
| **Railway** | $5/month free credits |
| **GitHub** | Unlimited public repos |
| **Total** | 100% FREE |

---

## 🧪 Test It

1. Go to your Vercel URL
2. Go to Prediction section
3. Upload an image
4. Should get results from Railway backend ✅

---

## 💾 How to Update Code

After deployment, updates are super easy:

```powershell
# Make changes locally
# ...

# Push to GitHub
git add .
git commit -m "Your changes"
git push

# ✅ Vercel & Railway auto-redeploy!
```

No manual deployment needed. Changes go live automatically!

---

## 🆘 Troubleshooting

### "Backend not responding"
- Check Railway URL is correct in `prediction-section.tsx`
- Make sure Flask server is running on Railway (check logs)
- Try: `https://your-railway-url/health` in browser

### "Vercel build failed"
- Check the build logs in Vercel dashboard
- Usually means a missing dependency
- Fix locally, push to GitHub, Vercel rebuilds

### "CORS errors"
- Add to Flask `ml/server.py`:
```python
from flask_cors import CORS
CORS(app)
```

### "Railway app sleeping"
- Free tier causes inactivity sleep
- Just access the URL again to wake it up
- Or upgrade to paid plan

---

## 🎁 Bonus: Custom Domain

Want `skinpro.com` instead of `vercel.app`?

1. Buy domain (~$10/year) from Namecheap, GoDaddy, etc.
2. In Vercel: Add custom domain
3. Follow DNS setup instructions
4. Done! ✅

---

## 📞 Support

- **Vercel Help**: https://vercel.com/help
- **Railway Docs**: https://railway.app/docs
- **GitHub Help**: https://docs.github.com

---

## 🎉 You're Done!

Your SkinPro app is now **live, free, and automatically updated** with every code push! 🚀

**Total setup time: ~20 minutes**  
**Monthly cost: $0** (within free tier)
