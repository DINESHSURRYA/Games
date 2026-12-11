# 🎮 HOW TO RUN — Devdas Plays Puzzle Game

---

## ✅ METHOD 1 — Easiest (No Server Needed)

> Use this if `start-game.bat` doesn't work

1. Open the folder `d:\live games\Color-Match-Picture-Stack\`
2. **Double-click `open-game-direct.bat`**
3. The game opens in your browser immediately ✅

> ⚠️ Audio effects may not work with this method. Use Method 2 for full features.

---

## ✅ METHOD 2 — Full Version (With Server)

1. Open the folder `d:\live games\Color-Match-Picture-Stack\`
2. **Double-click `start-game.bat`**
3. **Two windows will open:**
   - A black CMD window (launcher)
   - A blue PowerShell window (the server — **keep this open!**)
4. Your browser opens at **`http://localhost:8080`** automatically
5. Play the game! 🎮

> ⚠️ **Keep the PowerShell server window open** the whole time you are playing.
> Closing it stops the server and the game won't load.

---

## ✅ METHOD 3 — Manual (If Both .bat Files Fail)

1. Press **`Windows Key + R`**
2. Type `powershell` → press **Enter**
3. In the blue window, type exactly:

```
cd "d:\live games\Color-Match-Picture-Stack"
```
Then press **Enter**, then type:
```
powershell -ExecutionPolicy Bypass -File server.ps1
```
Then press **Enter**

4. Open your browser and go to:
```
http://localhost:8080
```

---

## ❌ Common Problems & Fixes

### Problem: `.bat` file flashes and disappears
**Fix:** Right-click `start-game.bat` → **Run as administrator**

### Problem: PowerShell says "execution of scripts is disabled"
**Fix:**
1. Press **`Windows Key + S`**, search **PowerShell**
2. Right-click → **Run as Administrator**
3. Type this and press Enter:
   ```
   Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
4. Type `Y` and press Enter
5. Now double-click `start-game.bat` again

### Problem: Browser shows "This site can't be reached"
**Fix:** The server isn't running. Do Method 3 above manually.

### Problem: Port 8080 already in use
**Fix:**
1. Open PowerShell (search in Start menu)
2. Type:
   ```
   netstat -ano | findstr :8080
   ```
3. Note the PID number on the right, then type:
   ```
   taskkill /PID <that number> /F
   ```
4. Now run `start-game.bat` again

### Problem: Antivirus blocked the .bat file
**Fix:** Right-click `start-game.bat` → **Properties** → at the bottom click **Unblock** → OK → double-click again

---

## 📺 After the Game Opens — OBS Setup

1. Open **OBS Studio**
2. Sources → **+** → **Window Capture**
3. Select your browser window
4. **Alt+drag** the red edges in OBS preview to crop to the game's 9:16 frame
5. Click **Start Recording** or **Start Streaming**

---

## 🛑 How to Stop the Game

1. Close your browser tab
2. Close the **PowerShell server window**
3. Done ✅

---

*Game folder: `d:\live games\Color-Match-Picture-Stack\`*
*Server file: `server.ps1` | Launcher: `start-game.bat`*
*Direct open (no server): `open-game-direct.bat`*
