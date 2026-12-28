# 🚀 How to Run Mobile App in VS Code - Step by Step

## Method 1: Using VS Code Terminal (Easiest)

### Step 1: Open VS Code
1. Open VS Code
2. Click **File → Open Folder**
3. Navigate to and select:
   ```
   c:\Users\hp\Desktop\Projects\legal pro\ethiopian-legal-ai-system\mobile
   ```
4. Click **Select Folder**

### Step 2: Open Terminal in VS Code
1. Press **Ctrl + `** (backtick key, below Esc)
   - OR click **View → Terminal** from menu
   - OR click **Terminal → New Terminal**

You'll see a PowerShell terminal at the bottom of VS Code.

### Step 3: Install Dependencies (First Time Only)
In the terminal, type:
```powershell
flutter pub get
```
Press **Enter**

Wait for it to finish (you'll see "Got dependencies!")

### Step 4: Run the App
In the same terminal, type:
```powershell
flutter run -d chrome
```
Press **Enter**

**That's it!** The app will:
- Build (takes 30-90 seconds first time)
- Automatically open Chrome at http://localhost:8080
- Show your mobile app!

---

## Method 2: Using VS Code Debugger (Best for Development)

### Step 1: Open the Mobile Folder
1. Open VS Code
2. **File → Open Folder**
3. Select: `mobile` folder
4. Click **Select Folder**

### Step 2: Install Flutter Extension (One-time setup)
1. Click **Extensions** icon on left sidebar (or press Ctrl+Shift+X)
2. Search for: **Flutter**
3. Click **Install** on "Flutter" by Dart Code
4. Wait for installation to complete
5. Reload VS Code if prompted

### Step 3: Open main.dart
1. In VS Code sidebar, navigate to: `lib/main.dart`
2. Click to open it

### Step 4: Select Device
1. Look at bottom-right corner of VS Code
2. You'll see device selector (might say "No Device")
3. Click on it
4. Select **Chrome (web-javascript)**

### Step 5: Run with Debugger
Press **F5** (or click **Run → Start Debugging**)

**OR**

Click the green **▶ Run** button at top-right

**The app will start!** Chrome opens automatically.

---

## Method 3: Using Command Palette

### Step 1: Open Folder
Open the `mobile` folder in VS Code

### Step 2: Open Command Palette
Press **Ctrl+Shift+P**

### Step 3: Run Flutter Command
Type: **Flutter: Run Flutter App**

Press **Enter**

### Step 4: Select Device
Choose **Chrome (web)**

App starts building!

---

## 🎯 What Happens After Running

```
Building...  (30-90 seconds first time)
   ↓
Compiling Dart to JavaScript...
   ↓
Starting web server...
   ↓
✅ Chrome opens automatically
   ↓
Your app appears at http://localhost:8080
```

---

## 🔥 Hot Reload (While App is Running)

### Automatic Hot Reload
1. Make any change to a `.dart` file
2. Press **Ctrl+S** (Save)
3. App reloads automatically in Chrome!

### Manual Hot Reload
In VS Code terminal:
- Press **r** → Hot reload
- Press **R** → Hot restart (full restart)
- Press **q** → Quit app

---

## 🛠️ Troubleshooting

### "flutter: command not found"
**Fix:**
1. Close VS Code
2. Open PowerShell as Administrator
3. Run:
   ```powershell
   $env:PATH += ";D:\flutter\bin"
   [Environment]::SetEnvironmentVariable("Path", $env:PATH, "Machine")
   ```
4. Restart VS Code

### "No devices found"
**Fix:**
1. In VS Code terminal:
   ```powershell
   flutter config --enable-web
   flutter devices
   ```
2. You should see "Chrome" in the list
3. If not, restart VS Code

### "Dependencies error"
**Fix:**
```powershell
flutter clean
flutter pub get
```

### Port 8080 already in use
**Fix:**
1. Stop the running app: Press **q** in terminal
2. Or specify different port:
   ```powershell
   flutter run -d chrome --web-port=8081
   ```

---

## 📋 Quick Reference

| Action | Command |
|--------|---------|
| Open Terminal | `Ctrl + `` |
| Install Dependencies | `flutter pub get` |
| Run App | `flutter run -d chrome` |
| Run with Debugger | Press `F5` |
| Hot Reload | Save file (`Ctrl+S`) |
| Stop App | Press `q` in terminal |
| Open Command Palette | `Ctrl+Shift+P` |

---

## 💡 Pro Tips

### 1. Split Terminal
- Right-click terminal → **Split Terminal**
- Run backend in one, mobile in another

### 2. Use Zen Mode
- Press **Ctrl+K Z** for distraction-free coding
- Press **Esc Esc** to exit

### 3. Quick Open Files
- Press **Ctrl+P**
- Type filename (e.g., "home_screen")
- Press **Enter**

### 4. Format Code
- Press **Shift+Alt+F** to auto-format Dart code

### 5. View All Flutter Commands
- Press **Ctrl+Shift+P**
- Type "Flutter"
- See all available commands

---

## 🎓 For Your Graduation Demo

### Best Setup:
1. **Open mobile folder** in VS Code
2. **Press F5** to start app
3. **Open in full Chrome window**
4. **Press F12** in Chrome for DevTools
5. **Press Ctrl+Shift+M** for mobile view
6. **Record or screenshot** your demo!

---

## ✅ Success Indicators

You'll know it's working when you see in VS Code terminal:

```
✓ Built build\web\main.dart.js
Launching lib\main.dart on Chrome in debug mode...
Waiting for connection from debug service on Chrome...
This app is linked to the debug service: ws://127.0.0.1:xxxxx
Debug service listening on ws://127.0.0.1:xxxxx

🔥  To hot reload changes while running, press "r" or "R".
```

**And Chrome opens showing your app!** 🎉

---

## 🆘 Still Having Issues?

### Check Flutter Installation
```powershell
flutter doctor
```

Should show:
- ✓ Flutter
- ✓ Chrome

### Check Flutter Version
```powershell
flutter --version
```

Should be Flutter 3.0 or higher

### Restart Everything
1. Close VS Code
2. Close all Chrome windows
3. Reopen VS Code
4. Open mobile folder
5. Try again

---

**You're ready! Open VS Code and follow Method 1 (Terminal) - it's the easiest!** 🚀
