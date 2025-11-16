# 🔧 Troubleshooting: Analyzer Script Not Found

**If you're getting "MODULE_NOT_FOUND" or "file not found" errors**

---

## ✅ Solution 1: Use Standalone Version (Recommended)

I've created a standalone version that works anywhere. **Copy this file to your Tenant App repository:**

### **Step 1: Copy the Standalone Script**

Copy `scripts/analyze-code-update-report-standalone.js` from this repo to your Tenant App repo:

```bash
# From Tenant App repository root
copy "..\2025-TrueVow-SaaS-Administration\scripts\analyze-code-update-report-standalone.js" .
```

Or manually copy the file content from:
- `scripts/analyze-code-update-report-standalone.js` in this repository

### **Step 2: Run from Tenant App Repository**

```bash
# From Tenant App repository root (where code-update-report.json is)
node analyze-code-update-report-standalone.js
```

---

## ✅ Solution 2: Run from SaaS Admin Repo with Full Path

If you want to run from this repository:

```bash
# From SaaS Administration repository
node scripts/analyze-code-update-report.js "C:\full\path\to\tenant-app\code-update-report.json"
```

---

## ✅ Solution 3: Verify File Exists

Check if the script exists:

```bash
# Windows PowerShell
Test-Path scripts\analyze-code-update-report.js

# Windows CMD
dir scripts\analyze-code-update-report.js

# Or check from this repo
cd C:\Users\yasha\OneDrive\Documents\TrueVow\Cursor\2025-TrueVow-SaaS-Administration
dir scripts\analyze-code-update-report.js
```

---

## ✅ Solution 4: Copy Script to Tenant App Repo

If you prefer to have the script in the Tenant App repository:

1. **Copy the script:**
   ```bash
   # From Tenant App repo root
   mkdir scripts
   copy "..\2025-TrueVow-SaaS-Administration\scripts\analyze-code-update-report.js" scripts\
   ```

2. **Run it:**
   ```bash
   node scripts/analyze-code-update-report.js
   ```

---

## 🎯 Quick Test

To verify Node.js can run the script:

```bash
# Test if script exists and is readable
node -e "console.log(require('fs').existsSync('scripts/analyze-code-update-report.js'))"

# Should output: true
```

---

## 📋 Complete Workflow (Easiest)

1. **Copy standalone script to Tenant App repo:**
   ```bash
   # From Tenant App repo root
   copy "..\2025-TrueVow-SaaS-Administration\scripts\analyze-code-update-report-standalone.js" .
   ```

2. **Run the analyzer:**
   ```bash
   node analyze-code-update-report-standalone.js
   ```

3. **Review the output** - it will show:
   - Which files are migrations (leave alone)
   - Which files are schema definitions (update)
   - Which files are application code (update)
   - Generated `code-update-categorized.json`

---

## 🆘 Still Having Issues?

1. **Check your current directory:**
   ```bash
   pwd  # Linux/Mac
   cd   # Windows
   ```

2. **Verify the report file exists:**
   ```bash
   dir code-update-report.json  # Windows
   ls code-update-report.json   # Linux/Mac
   ```

3. **Try absolute path:**
   ```bash
   node "C:\full\path\to\analyze-code-update-report-standalone.js" "C:\full\path\to\code-update-report.json"
   ```

---

**The standalone version is the easiest solution - just copy it to your Tenant App repo and run it!**

