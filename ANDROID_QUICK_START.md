# Android App Quick Start Checklist

## ✅ Completed Setup

- [x] Capacitor framework installed
- [x] Android platform added
- [x] Project configured for app name "SkinPro"
- [x] Package ID set to "com.skinpro.app"
- [x] Web directory configured to use Next.js build output (`out/`)
- [x] Deployment guide created

---

## 📋 Next Steps (In Order)

### Phase 1: Environment Setup (~30 mins)

- [ ] Download **Android Studio** (https://developer.android.com/studio)
  - Size: ~900 MB
  - Installation: ~20 mins
  
- [ ] Launch Android Studio and wait for initial setup (3-5 mins)

- [ ] Install Android SDK if prompted (auto with Android Studio)

---

### Phase 2: Build & Sync (~10 mins)

- [ ] Open PowerShell in project directory
  
- [ ] Build Next.js for production:
  ```powershell
  Push-Location "E:\project1L\skinpro\project1\project1"
  node ".\node_modules\next\dist\bin\next" build
  ```
  
- [ ] Sync to Android:
  ```powershell
  npx cap sync android
  ```

---

### Phase 3: Test (~30 mins)

- [ ] Open `project1/android` folder in Android Studio

- [ ] Create Android Virtual Device (Pixel 6, API 33+)

- [ ] Run on emulator:
  ```powershell
  npx cap run android
  ```

- [ ] Test image upload and prediction
  - Go to `/prediction` section
  - Upload test image
  - Verify ML model responds

---

### Phase 4: Deploy to Play Store (Optional, ~2 hours)

- [ ] Create Google Play Developer account ($25)
  - Link: https://play.google.com/console

- [ ] Create signed release build:
  - In Android Studio: **Build → Generate Signed Bundle / APK**
  - Select "Android App Bundle"
  - Create signing key and save `.jks` file securely
  - Choose "Release" build variant

- [ ] Prepare app store listing:
  - [ ] Add 5+ app screenshots (1280×720px)
  - [ ] Write app description
  - [ ] Add privacy policy URL
  - [ ] Select category (Health & Fitness)
  - [ ] Add content rating

- [ ] Upload AAB file and submit for review
  - Review time: 24-48 hours

---

## 📂 Key Files & Directories

| Path | Purpose |
|------|---------|
| `capacitor.config.ts` | Capacitor config (app name, ID, web directory) |
| `android/` | Android native project |
| `android/app/build.gradle` | Android build configuration |
| `android/app/src/main/AndroidManifest.xml` | Permissions and app metadata |
| `out/` | Next.js build output (web files) |
| `package.json` | Node dependencies (includes Capacitor) |

---

## 🔑 Important Notes

### For ML Backend
- **Cloud option** (recommended for Play Store):
  - Host Flask server on cloud (AWS, Railway, Google Cloud)
  - App connects to `https://your-api.com/api/predict`
  - Smaller app download (~10-20 MB)

- **On-device option** (if needed):
  - Bundle TFLite models in APK
  - Requires embedding Python or ONNX Runtime
  - Larger app size (~100-150 MB)

### For Camera Permissions
- Android 13+ requires runtime permissions
- Capacitor handles most automatically
- Add to `AndroidManifest.xml`:
  ```xml
  <uses-permission android:name="android.permission.CAMERA" />
  <uses-permission android:name="android.permission.INTERNET" />
  ```

### For Google Play Store
- Minimum SDK: API 24 (Android 7.0)
- Target SDK: API 34+ (Android 14+)
- Signing key `.jks` file must be saved securely
- Password protect the key file

---

## ⏱️ Time Estimates

| Task | Time |
|------|------|
| Android Studio setup | 30-45 mins |
| Build & Sync | 5-10 mins |
| Testing on emulator | 20-30 mins |
| Google Play setup | 30-45 mins |
| Build release APK/AAB | 5-10 mins |
| Submit to Play Store | 5 mins |
| Review by Google | 24-48 hours |
| **Total** | **~3-4 hours** (excluding review wait) |

---

## 🆘 Common Issues

### "out directory doesn't exist"
```powershell
# Build Next.js first
node ".\node_modules\next\dist\bin\next" build
```

### "Gradle sync failed"
- Open Android Studio SDK Manager: **Tools → SDK Manager**
- Install/update Android SDK (API 34)
- Restart Android Studio

### "Camera not working on emulator"
- Emulator may not have camera support
- Use physical device for testing
- Or enable camera in emulator settings

### "App bundle too large"
- Compress images in `public/`
- Remove unused npm packages
- Use cloud backend (not on-device ML)

---

## 📞 Support Links

- **Capacitor**: https://capacitorjs.com/docs
- **Android Studio**: https://developer.android.com/studio
- **Google Play Console**: https://play.google.com/console
- **Android Permissions**: https://developer.android.com/guide/topics/permissions/overview

---

**You're set! Start with Android Studio installation whenever ready. 🚀**
