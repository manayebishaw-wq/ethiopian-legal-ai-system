# 🚀 How to Run the Mobile App

## Quick Start (Windows)

### 1. Install Flutter (if not installed)

```powershell
# Check if Flutter is installed
flutter --version

# If not installed, download from: https://flutter.dev/docs/get-started/install/windows
```

### 2. Install Dependencies

```powershell
cd "c:\Users\hp\Desktop\Projects\legal pro\ethiopian-legal-ai-system\mobile"
flutter pub get
```

### 3. Connect Device or Start Emulator

**Option A: Android Phone (USB Debugging)**
1. Enable Developer Options on your Android phone
2. Enable USB Debugging
3. Connect via USB
4. Check connection: `flutter devices`

**Option B: Android Emulator**
1. Open Android Studio
2. Tools → Device Manager
3. Create/Start Virtual Device

**Option C: Chrome (for testing UI)**
```powershell
flutter run -d chrome
```

### 4. Run the App

```powershell
# Run on connected device
flutter run

# Or specify device
flutter run -d <device-id>

# Hot reload: Press 'r' in terminal
# Hot restart: Press 'R' in terminal
```

## 📱 Build APK for Distribution

```powershell
# Release build
flutter build apk --release

# Output: build/app/outputs/flutter-apk/app-release.apk

# Install on device
adb install build/app/outputs/flutter-apk/app-release.apk
```

## 🎨 App Features to Test

1. **Home Screen** - Glassmorphic design with animated cards
2. **Search** - Text and filter-based search
3. **Voice Search** - Tap floating mic button
4. **Quick Actions** - Tap category cards
5. **Featured Documents** - Swipe horizontally
6. **Recent Searches** - Tap to re-search

## 🔧 Troubleshooting

### "Flutter command not found"
```powershell
# Add to PATH: C:\src\flutter\bin
$env:PATH += ";C:\src\flutter\bin"
```

### "SDK location not found"
Create `mobile/android/local.properties`:
```
sdk.dir=C:\\Users\\hp\\AppData\\Local\\Android\\sdk
```

### Dependencies error
```powershell
flutter clean
flutter pub get
```

### Hot reload not working
Press `Shift + R` for hot restart

## 📲 Test Voice Search

1. Tap the floating microphone button (bottom-right)
2. Grant microphone permission
3. Speak your query in Amharic or English
4. See real-time visualization
5. Tap "Stop Recording"
6. View transcript and search results

## 🌐 Connect to Backend

Make sure the backend is running:
```powershell
# Terminal 1: Start backend
cd "c:\Users\hp\Desktop\Projects\legal pro\ethiopian-legal-ai-system\backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Then update `lib/core/config/api_config.dart`:
```dart
// For Android Emulator
static const baseUrl = 'http://10.0.2.2:8000';

// For physical device on same WiFi
static const baseUrl = 'http://YOUR_PC_IP:8000';
```

## 🎯 VS Code Flutter Commands

- **Run App:** `F5` or Run → Start Debugging
- **Hot Reload:** Save file or `Ctrl+S`
- **Hot Restart:** `Ctrl+Shift+F5`
- **Open DevTools:** Click "Open DevTools" in Debug Console

## ✅ Success Indicators

- App launches with dark glassmorphic theme
- Search bar with blur effect visible
- Quick action cards animate on load
- Floating mic button glows on tap
- Smooth scrolling and transitions

Enjoy your Ethiopian Legal AI Mobile App! 🇪🇹
