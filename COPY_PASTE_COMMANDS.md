# Copy & Paste Commands for Deployment

## Step 1: Push to GitHub

**First**, create a GitHub repo at: https://github.com/new (name it "skinpro")

Then copy-paste this command (replace YOUR_USERNAME):

```powershell
cd "E:\project1L\skinpro\project1"; git remote add origin https://github.com/YOUR_USERNAME/skinpro.git; git branch -M main; git push -u origin main
```

After success, you'll see your code on GitHub ✅

---

## Step 2: Deploy Frontend

1. Go to: https://vercel.com/new
2. Click "Import Git Repository"
3. Select your `skinpro` repo
4. **SET ROOT DIRECTORY TO: `project1`** (IMPORTANT!)
5. Click "Deploy"
6. Wait 2-3 minutes
7. Copy your **Vercel URL** (e.g., https://skinpro-abc123.vercel.app)

---

## Step 3: Deploy Backend

1. Go to: https://railway.app/new
2. Click "Deploy from GitHub repo"
3. Find and select your `skinpro` repository
4. Click "Deploy"
5. Wait 2-3 minutes
6. Copy your **Railway URL** (e.g., https://skinpro-prod-xyz.railway.app)

---

## Step 4: Connect Frontend to Backend

Replace `YOUR_RAILWAY_URL` with your actual Railway URL from Step 3:

```powershell
cd "E:\project1L\skinpro\project1\project1\components"
# Now edit prediction-section.tsx and find this line (around 95):
# const res = await fetch("/api/predict", {
# 
# Change it to:
# const res = await fetch("https://YOUR_RAILWAY_URL/predict", {
# 
# (Replace YOUR_RAILWAY_URL with your actual Railway URL)
```

**How to edit in VS Code:**
1. Open `E:\project1L\skinpro\project1\project1\components\prediction-section.tsx`
2. Use Ctrl+F to find: `/api/predict`
3. Replace with: `https://YOUR_RAILWAY_URL/predict`
4. Save (Ctrl+S)

Then push the change:

```powershell
cd "E:\project1L\skinpro\project1"
git add .
git commit -m "Add Railway backend URL"
git push
```

Vercel auto-redeploys! ✅

---

## 🎊 Done!

Your app is now LIVE:
- **Frontend**: https://skinpro-abc123.vercel.app
- **Backend**: https://skinpro-prod-xyz.railway.app
- **Cost**: $0/month
- **Automatic updates**: Just push to Git!

---

## Keep Updating Your App

Every time you want to update:

```powershell
cd "E:\project1L\skinpro\project1"
# Make your changes in VS Code...
git add .
git commit -m "Your change description"
git push
# Both Vercel & Railway auto-update!
```

Done! 🚀
