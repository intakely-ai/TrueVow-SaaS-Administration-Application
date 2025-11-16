# 🔍 How to Use the Code Analyzer

**Troubleshooting guide for analyzing code-update-report.json**

---

## Problem: "code-update-categorized.json not found"

This file is **generated** by the analyzer script. You need to run the analyzer first!

---

## Solution: Run the Analyzer

### **Option 1: Auto-Find and Analyze (Easiest)**

The script will search for the report file automatically:

```bash
npm run find-and-analyze
```

This will:
1. Search for `code-update-report.json` in common locations
2. Run the analyzer automatically
3. Generate `code-update-categorized.json`

---

### **Option 2: Specify Report File Path**

If you know where the report file is:

```bash
# If report is in current directory
npm run analyze-code-report

# If report is in a different location
node scripts/analyze-code-update-report.js path/to/code-update-report.json

# Example: If report is in Tenant App repository
node scripts/analyze-code-update-report.js ../tenant-app/code-update-report.json
```

---

### **Option 3: Generate Report First**

If you haven't generated the report yet:

```bash
# Run the scanner first (in Tenant App repository)
npm run find-tenant-code-refs

# Then run the analyzer
npm run find-and-analyze
```

---

## 📍 Where is the Report File?

The `code-update-report.json` file is created by the `find-tenant-code-references.js` script.

**Common locations:**
- Root of the repository where you ran the scan
- Same directory as the script
- Check the console output from when you ran the scan

**File name variations:**
- `code-update-report.json` (most common)
- `code_update_report.json`
- `codeUpdateReport.json`

---

## 🔍 Finding the Report File Manually

### **Windows (PowerShell):**
```powershell
Get-ChildItem -Recurse -Filter "code-update-report.json" | Select-Object FullName
```

### **Linux/Mac:**
```bash
find . -name "code-update-report.json" -type f
```

---

## ✅ Expected Output

After running the analyzer successfully, you should see:

1. **Console output** showing:
   - File categorization
   - Action plan
   - Summary

2. **Generated file:** `code-update-categorized.json` in the same directory as the report

---

## 🎯 Quick Workflow

```bash
# Step 1: If you haven't scanned yet, run the scanner
npm run find-tenant-code-refs

# Step 2: Run the analyzer (auto-finds the report)
npm run find-and-analyze

# Step 3: Review the output and follow the action plan
```

---

## 🆘 Still Can't Find It?

1. **Check the console output** from when you ran `find-tenant-code-refs`
   - It should show where the report was saved

2. **Check the script output:**
   - Look for: `📄 Detailed report saved to: code-update-report.json`

3. **Run the scanner again:**
   ```bash
   npm run find-tenant-code-refs
   ```
   - Note the output path

4. **Provide the path manually:**
   ```bash
   node scripts/analyze-code-update-report.js "C:\full\path\to\code-update-report.json"
   ```

---

## 📝 File Locations Summary

| File | Created By | Location |
|------|------------|----------|
| `code-update-report.json` | `find-tenant-code-refs` | Repository root where scan was run |
| `code-update-categorized.json` | `analyze-code-report` | Same directory as report file |

---

**Try running: `npm run find-and-analyze`**

