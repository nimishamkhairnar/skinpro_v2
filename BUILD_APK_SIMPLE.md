# Build SkinPro APK - Simple Guide

Just want an APK file to run? This is the fastest way.

---

## 🚀 Quick Build (5 minutes)

### Step 1: Build Next.js
```powershell
Push-Location "E:\project1L\skinpro\project1\project1"
node ".\node_modules\next\dist\bin\next" build
```

✅ Creates `out/` folder with your web app files

### Step 2: Sync to Android
```powershell
npx cap sync android
```

✅ Copies web files to Android project

### Step 3: Build APK

**Option A: Quickest (Debug APK - 2 mins)**
```powershell
cd android
.\gradlew assembleDebug
```

✅ Creates: `android/app/build/outputs/apk/debug/app-debug.apk`

**Option B: Better Quality (Release APK - 5 mins, one-time setup)**
```powershell
cd android
.\gradlew assembleRelease
```

✅ Creates: `android/app/build/outputs/apk/release/app-release.apk`

---

## 📦 APK Files

### Debug APK (`app-debug.apk`)
- **Size**: ~50-70 MB
- **Build time**: ~2 minutes
- **Installation**: Works on any Android device
- **Testing**: Perfect for testing
- **Sharing**: Works, but not for production
- **Use case**: Personal testing, dev team, friends

### Release APK (`app-release.apk`)
- **Size**: ~40-50 MB (smaller, optimized)
- **Build time**: ~5 minutes
- **Installation**: Works on any Android device
- **Sharing**: Best for distribution
- **Use case**: Wider sharing, more stable

---

## 📱 Install & Run

### On Android Emulator
```powershell
# Connect emulator or device, then:
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### On Physical Phone (USB Connection)
1. Connect phone via USB cable
2. Enable "Developer Mode" on phone (Settings > About > tap Build Number 7 times)
3. Enable "USB Debugging" in Developer Options
4. Run:
```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### On Physical Phone (No USB)
1. Build APK (steps above)
2. Copy `app-debug.apk` to phone (email, cloud drive, USB, etc.)
3. Open file manager on phone
4. Tap APK file → Install

---

## 🎯 Commands Summary

```powershell
# Build Next.js
node ".\node_modules\next\dist\bin\next" build

# Sync to Android
npx cap sync android

# Build debug APK (quickest)
cd android && .\gradlew assembleDebug

# Build release APK (optimized)
cd android && .\gradlew assembleRelease

# Install debug APK on connected device
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

# Launch app on device
adb shell am start -n com.skinpro.app/com.skinpro.app.MainActivity
```

---

## ✅ Your APK is Ready When...

After `.\gradlew assembleDebug` completes, you'll see:
```
BUILD SUCCESSFUL in XXXs
```

Find your APK here:
```
E:\project1L\skinpro\project1\project1\android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 🧪 Test the APK

What to test after installing:
1. ✅ App opens
2. ✅ Can upload image
3. ✅ Can use camera
4. ✅ Image analysis works (needs ML server running)
5. ✅ Results display correctly

---

## For ML Backend (Important!)

The app will call your Flask server. Make sure it's running:

```powershell
Push-Location "E:\project1L\skinpro\project1\project1\ml"
python server.py
```

⚠️ **Note**: If testing on emulator, use `10.0.2.2` instead of `localhost`

---

## 🆘 Troubleshooting

### "gradlew command not found"
```powershell
# Make sure you're in android folder
cd E:\project1L\skinpro\project1\project1\android
```

### "Build failed - SDK not found"
Install Android SDK via Android Studio:
- Open Android Studio
- Tools → SDK Manager
- Install Android SDK (API 33+)

### "APP keeps crashing"
- Check Flask server is running
- Check network connectivity
- Try debug version (more logs): `.\gradlew assembleDebug`

---

## 📊 File Sizes

| APK | Size |
|-----|------|
| Debug | ~65 MB |
| Release | ~45 MB |

(Depends on your next build size)

---

## 🎁 Share Your APK

Once you have `app-debug.apk`:
1. Email it to friends
2. Upload to file sharing (Google Drive, etc.)
3. They can install directly on their Android phone

---

## That's It! 🎉

**Your APK is ready to build and run.** No Play Store needed.

**Next step**: Run the build command above and you'll have a working APK in 5-10 minutes!
