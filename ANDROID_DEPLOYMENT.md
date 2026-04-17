# SkinPro Android App Deployment Guide

## ✅ Status: Capacitor Initialized

Your SkinPro web app is now ready to be built and deployed as an Android app using **Capacitor**. This guide walks you through the remaining steps.

---

## Prerequisites

### Required Downloads (Free)
1. **Android Studio** - https://developer.android.com/studio
   - Recommended: Latest version
   - Includes Android SDK, emulator, and build tools

2. **Java Development Kit (JDK)** 
   - Android Studio includes JDK 17+ (recommended)
   - Or download separately: https://www.oracle.com/java/technologies/downloads/

3. **Git** (for version control)
   - https://git-scm.com/download/win

---

## Step 1: Build Next.js for Production

Before building the Android app, you need to generate static files:

```powershell
Push-Location "E:\project1L\skinpro\project1\project1"
node ".\node_modules\next\dist\bin\next" build
```

✅ This creates an `out/` directory with static files that Capacitor will use.

---

## Step 2: Sync Files to Android

After building, sync the web assets to the Android project:

```powershell
Push-Location "E:\project1L\skinpro\project1\project1"
npx cap sync android
```

✅ This copies `out/` files to `android/app/src/main/assets/public/`

---

## Step 3: Open Android Studio

1. Open **Android Studio**
2. Click **File → Open**
3. Navigate to: `E:\project1L\skinpro\project1\project1\android`
4. Click **OK**

Android Studio will:
- Index the project (takes 1-2 minutes)
- Download Gradle and dependencies
- Prepare the build environment

---

## Step 4: Build the APK (Optional Testing)

### Option A: Build for Testing (Debug APK)

```powershell
Push-Location "E:\project1L\skinpro\project1\project1\android"
.\gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- Use this to test on an emulator or physical device via USB

### Option B: Build for Release (Play Store)

In Android Studio:
1. Click **Build → Generate Signed Bundle / APK**
2. Select **Android App Bundle** (required for Play Store)
3. Create a signing key (one-time):
   - **Key store path**: Save somewhere safe (e.g., `skinpro.jks`)
   - **Password**: Create a strong password
   - **Key alias**: `skinpro`
   - **Key password**: Same as above
4. Select **Release** build variant
5. Click **Create**

✅ Output: `app-release.aab` (upload to Google Play Console)

---

## Step 5: Configure App Permissions

Edit `android/app/src/main/AndroidManifest.xml`:

```xml
<!-- Add these inside <manifest> tag -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

---

## Step 6: Enable Native Camera Access (Optional Enhancement)

The web app already uses camera via `getUserMedia()`, but for better native integration:

### Install Capacitor Camera Plugin

```powershell
Push-Location "E:\project1L\skinpro\project1\project1"
npm install @capacitor/camera
npx cap sync android
```

### Use Camera Plugin in prediction-section.tsx

```typescript
import { Camera } from '@capacitor/camera';

// Replace navigator.mediaDevices.getUserMedia with Capacitor camera
const startCamera = async () => {
  try {
    const photo = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: 'base64'
    });
    setImage(`data:image/jpeg;base64,${photo.base64String}`);
  } catch (error) {
    alert('Camera access denied');
  }
};
```

---

## Step 7: Test on Android Emulator

1. In Android Studio: **Tools → Device Manager**
2. Create a new virtual device:
   - **Device**: Pixel 6 (recommended)
   - **API Level**: 33+ (Android 13+)
   - **RAM**: 4GB minimum
3. Click **Play** to start the emulator
4. Build and run:
   ```powershell
   Push-Location "E:\project1L\skinpro\project1\project1"
   npx cap run android
   ```

---

## Step 8: Upload to Google Play Store

### Requirements:
- **Google Play Developer Account** ($25 one-time fee)
- **Signed APK/Bundle** (created in Step 4)
- **App Screenshots** (5 minimum, 1280×720px recommended)
- **App Description & Privacy Policy**
- **Category**: Health & Fitness or Medical

### Process:
1. Go to https://play.google.com/console
2. Click **Create app**
3. Fill in app details (name, description, category)
4. Upload app bundle from Step 4B
5. Add screenshots, description, and privacy policy
6. Submit for review (takes 24-48 hours)

---

## ML Backend Setup for Android

### Option 1: Cloud Backend (Recommended)
- Host Flask server on a cloud platform (AWS, Google Cloud, Railway, etc.)
- Update API endpoint in your app to point to cloud URL
- No need to bundle ML models in the app (smaller download)

```typescript
// In prediction-section.tsx
const API_URL = "https://your-cloud-backend.com/api";
const response = await fetch(`${API_URL}/predict`, { ... });
```

### Option 2: On-Device TFLite Models
- Bundle TFLite models in the APK
- Run predictions locally without internet
- Larger app size (~50-100MB)
- Better privacy

---

## Common Issues & Solutions

### Issue: "Failed to sync"
```powershell
# Clear caches and rebuild
Push-Location "E:\project1L\skinpro\project1\project1"
npx cap clear
npx cap sync android
```

### Issue: "Gradle build failed"
- Ensure Android SDK is installed (via Android Studio SDK Manager)
- Update build.gradle:
  ```gradle
  android {
    compileSdk 34
    targetSdk 34
    minSdk 24
  }
  ```

### Issue: "Camera not working"
- Check AndroidManifest.xml has camera permission
- Request runtime permissions in app.tsx:
  ```typescript
  import { Capacitor } from '@capacitor/core';
  
  const requestPermissions = async () => {
    if (Capacitor.isNativePlatform()) {
      // Capacitor handles permissions automatically
    }
  };
  ```

---

## File Structure

```
project1/
  ├── out/                          ← Next.js build output
  ├── android/                       ← Android project (generated)
  │   ├── app/src/main/
  │   │   ├── AndroidManifest.xml
  │   │   ├── assets/public/        ← Your web files go here
  │   │   └── java/                 ← Java/Kotlin code
  │   └── build.gradle
  ├── capacitor.config.ts            ← Capacitor configuration
  ├── package.json
  └── ...

```

---

## Next Steps

1. ✅ Install Android Studio
2. ✅ Build Next.js: `npm run build` (or the build command shown above)
3. ✅ Sync to Android: `npx cap sync android`
4. ✅ Open `android/` folder in Android Studio
5. ✅ Test on emulator or physical device
6. ✅ Create Google Play Developer account
7. ✅ Build release APK/AAB
8. ✅ Upload to Play Store

---

## Estimated Effort

- **Setup**: 1-2 hours (Android Studio download + configuration)
- **Testing**: 1 hour (emulator or device testing)
- **Deployment**: 1-2 hours (Play Store setup + submission)

**Total**: ~4 hours for full deployment to Play Store

---

## Support & Resources

- **Capacitor Docs**: https://capacitorjs.com/docs
- **Android Studio Guide**: https://developer.android.com/studio/intro
- **Google Play Console**: https://play.google.com/console
- **Capacitor Community**: https://ionic.slack.com

---

## Security Checklist

- [ ] API keys are not hardcoded (use `.env.local`)
- [ ] HTTPS is used for all backend communications
- [ ] Camera permissions are requested at runtime
- [ ] User data is never stored locally without consent
- [ ] Privacy policy is included in app

---

**Good luck with your Android app! 🚀**
