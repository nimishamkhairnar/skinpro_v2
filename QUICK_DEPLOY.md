# Quick Deploy in 3 Steps

## Step 1: Push to GitHub
```powershell
cd "E:\project1L\skinpro\project1"
git config --global user.email "your@email.com"
git config --global user.name "Your Name"
git add .
git commit -m "Deploy setup"
git remote add origin https://github.com/YOUR_USERNAME/skinpro.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy Frontend
1. Go to https://vercel.com/new
2. Connect GitHub → Select your `skinpro` repo
3. Set **Root Directory** to `project1`
4. Click "Deploy"
5. Wait 2-3 mins, copy your Vercel URL

## Step 3: Deploy Backend
1. Go to https://railway.app/new
2. Deploy from GitHub → Select `skinpro` repo
3. Railway auto-detects Python, deploys `ml/server.py`
4. Wait 2-3 mins, copy your Railway URL

## Step 4: Connect Them
Update `project1/components/prediction-section.tsx`:
```typescript
// Change this:
const res = await fetch("/api/predict", {

// To this:
const res = await fetch("https://YOUR_RAILWAY_URL/predict", {
```

## Step 5: Push Update
```powershell
git add .
git commit -m "Add backend URL"
git push
```

✅ Done! Your app is live and auto-updates with every push!

---

## Your Live URLs
- **Frontend**: https://skinpro-xyz.vercel.app (with your domain)
- **Backend**: https://skinpro-prod-xyz.railway.app (with your domain)
