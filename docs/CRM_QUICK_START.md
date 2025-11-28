# ⚡ CRM Integration - Quick Start

**Everything is ready! Here's how to get started:**

---

## 🚀 **Start FastAPI Service**

### **Option 1: NPM Script (Easiest)**
```bash
npm run crm-api:start
```

### **Option 2: PowerShell Script**
```powershell
.\scripts\start-crm-api.ps1
```

### **Option 3: Manual**
```bash
cd services/crm-api
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

---

## ✅ **Verify It's Working**

### **Test Health Check:**
```bash
curl http://localhost:8001/health
```

**Expected:**
```json
{"status":"healthy","service":"crm-api"}
```

### **Run Test Client:**
```bash
npm run crm-api:test
```

Or:
```powershell
.\scripts\test-crm-api.ps1
```

---

## 🎯 **What Was Built**

### **✅ Complete Implementation:**

1. **PI-Specific CRM Clients:**
   - CASEpeer (PI #1)
   - CloudLex (PI #2)
   - Filevine (PI #3)

2. **FastAPI Service:**
   - Replaces `spawn()` calls
   - HTTP-based service
   - All 5 CRM providers supported

3. **OAuth Management:**
   - OAuth authorization flow
   - OAuth callback handler
   - API key connection
   - Connection management UI

4. **TypeScript Integration:**
   - FastAPI client library
   - Updated all sync routes
   - Full support for all providers

---

## 📋 **Next Steps**

1. **Start the service** (see above)
2. **Configure environment:**
   ```bash
   # .env.local
   CRM_API_URL=http://localhost:8001
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **Test in UI:**
   - Navigate to: `http://localhost:3000/tools/crm`
   - Connect a CRM provider
   - Test lead/booking sync

---

## 📚 **Full Documentation**

- **Startup Guide:** `docs/CRM_STARTUP_GUIDE.md`
- **Complete Implementation:** `docs/CRM_COMPLETE_IMPLEMENTATION.md`
- **API Documentation:** `services/crm-api/README.md`

---

**Status:** ✅ **Ready to use!**

