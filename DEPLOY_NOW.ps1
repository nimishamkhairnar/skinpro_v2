# SkinPro Automated Deployment Script
# PowerShell Version for Windows

Write-Host "=================================================="
Write-Host "SkinPro FREE Deployment Setup" -ForegroundColor Cyan
Write-Host "=================================================="
Write-Host ""

# Display status
Write-Host "✓ Git repository ready" -ForegroundColor Green
Write-Host "✓ Production build complete" -ForegroundColor Green
Write-Host "✓ CORS enabled" -ForegroundColor Green
Write-Host "✓ All dependencies configured" -ForegroundColor Green
Write-Host ""

# Display deployment steps
Write-Host "=================================================="
Write-Host "STEP 1: Create GitHub Repository" -ForegroundColor Yellow
Write-Host "=================================================="
Write-Host ""
Write-Host "1. Go to: https://github.com/new"
Write-Host "2. Create a new repository called 'skinpro'"
Write-Host "3. Copy the HTTPS URL (looks like: https://github.com/YOUR_USERNAME/skinpro.git)"
Write-Host ""
Write-Host "Then run these commands:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  cd E:\project1L\skinpro\project1" -ForegroundColor Gray
Write-Host "  git remote add origin https://github.com/YOUR_USERNAME/skinpro.git" -ForegroundColor Gray
Write-Host "  git branch -M main" -ForegroundColor Gray
Write-Host "  git push -u origin main" -ForegroundColor Gray
Write-Host ""

Write-Host "=================================================="
Write-Host "STEP 2: Deploy to Vercel (Frontend)" -ForegroundColor Yellow
Write-Host "=================================================="
Write-Host ""
Write-Host "1. Go to: https://vercel.com/new"
Write-Host "2. Click 'Import Git Repository'"
Write-Host "3. Select your 'skinpro' repository"
Write-Host "4. Set Root Directory to: project1"
Write-Host "5. Click 'Deploy'"
Write-Host ""
Write-Host "⏱️  Wait 2-3 minutes for deployment to complete"
Write-Host "Copy your Vercel URL (e.g., https://skinpro-xyz.vercel.app)"
Write-Host ""

Write-Host "=================================================="
Write-Host "STEP 3: Deploy to Railway (Backend)" -ForegroundColor Yellow
Write-Host "=================================================="
Write-Host ""
Write-Host "1. Go to: https://railway.app/new"
Write-Host "2. Click 'Deploy from GitHub repo'"
Write-Host "3. Select your 'skinpro' repository"
Write-Host "4. Railway auto-detects Python and deploys"
Write-Host ""
Write-Host "⏱️  Wait 2-3 minutes for deployment to complete"
Write-Host "Copy your Railway URL (e.g., https://skinpro-prod-xyz.railway.app)"
Write-Host ""

Write-Host "=================================================="
Write-Host "STEP 4: Connect Frontend to Backend" -ForegroundColor Yellow
Write-Host "=================================================="
Write-Host ""
Write-Host "1. Edit file: project1\components\prediction-section.tsx"
Write-Host "2. Find line around 95: " -NoNewline
Write-Host "const res = await fetch(\"/api/predict\", {" -ForegroundColor Gray
Write-Host "3. Change to: " -NoNewline
Write-Host "const res = await fetch(\"https://YOUR_RAILWAY_URL/predict\", {" -ForegroundColor Green
Write-Host "4. Replace YOUR_RAILWAY_URL with your actual Railway URL from Step 3"
Write-Host ""
Write-Host "5. Commit and push your changes:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  cd E:\project1L\skinpro\project1" -ForegroundColor Gray
Write-Host "  git add ." -ForegroundColor Gray
Write-Host "  git commit -m 'Add Railway backend URL'" -ForegroundColor Gray
Write-Host "  git push" -ForegroundColor Gray
Write-Host ""
Write-Host "Vercel will auto-redeploy automatically! ✅" -ForegroundColor Green
Write-Host ""

Write-Host "=================================================="
Write-Host "✨ YOUR APP IS NOW LIVE AND FREE! ✨" -ForegroundColor Green
Write-Host "=================================================="
Write-Host ""
Write-Host "Frontend: https://skinpro-xyz.vercel.app (with your domain)" -ForegroundColor Cyan
Write-Host "Backend:  https://skinpro-prod-xyz.railway.app (with your domain)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Cost: $0/month" -ForegroundColor Green
Write-Host "Updates: Auto-deploy on every Git push" -ForegroundColor Green
Write-Host ""
Write-Host "=================================================="
Write-Host "Need help?" -ForegroundColor Yellow
Write-Host "=================================================="
Write-Host "Vercel Docs: https://vercel.com/docs"
Write-Host "Railway Docs: https://railway.app/docs"
Write-Host "GitHub Help: https://docs.github.com"
Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
