# SkinPro APK - Command Cheat Sheet

Copy & paste these commands to build your APK.

---

## Build APK in 3 Steps

### Step 1: Build Next.js
```powershell
Push-Location "E:\project1L\skinpro\project1\project1"
node ".\node_modules\next\dist\bin\next" build
```

### Step 2: Sync to Android  
```powershell
npx cap sync android
```

### Step 3: Build APK (pick one)

**Debug (Fastest - 2 mins):**
```powershell
cd android
.\gradlew assembleDebug
```

**Release (Optimized - 5 mins):**
```powershell
cd android
.\gradlew assembleRelease
```

---

## Find Your APK

**Debug APK path:**
```
E:\project1L\skinpro\project1\project1\android\app\build\outputs\apk\debug\app-debug.apk
```

**Release APK path:**
```
E:\project1L\skinpro\project1\project1\android\app\build\outputs\apk\release\app-release.apk
```

---

## Install on Device

**Via USB (if phone connected):**
```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

**Manual (no USB):**
1. Copy APK to phone via email/cloud
2. Open file manager on phone
3. Tap APK → Install

---

## Keep ML Server Running

Open another terminal and run:
```powershell
Push-Location "E:\project1L\skinpro\project1\project1\ml"
python server.py
```

---

## That's All! 🎉

Your APK is ready to use after Step 3. Share it with anyone!
