# 🚀 CRM Integration Startup Guide

**Quick start guide for running the CRM integration system**

---

## 📋 **Prerequisites**

- Python 3.11+ installed
- Node.js 18+ installed
- Next.js app running (port 3000)
- FastAPI service will run on port 8001

---

## 🚀 **Quick Start**

### **Option 1: Use Startup Scripts (Recommended)**

**Windows (PowerShell):**
```powershell
.\scripts\start-crm-api.ps1
```

**Linux/Mac:**
```bash
chmod +x scripts/start-crm-api.sh
./scripts/start-crm-api.sh
```

### **Option 2: Manual Start**

**1. Navigate to CRM API directory:**
```bash
cd services/crm-api
```

**2. Create virtual environment (first time only):**
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

**3. Install dependencies:**
```bash
pip install -r requirements.txt
```

**4. Start FastAPI service:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

---

## ✅ **Verify Service is Running**

### **1. Check Health Endpoint:**
```bash
curl http://localhost:8001/health
```

**Expected response:**
```json
{
  "status": "healthy",
  "service": "crm-api"
}
```

### **2. Run Test Client:**
```bash
# Windows
.\scripts\test-crm-api.ps1

# Linux/Mac
./scripts/test-crm-api.sh
```

Or manually:
```bash
cd services/crm-api
python test_client.py
```

---

## 🔧 **Configuration**

### **Environment Variables**

Create `.env.local` in project root:
```bash
# CRM FastAPI Service URL
CRM_API_URL=http://localhost:8001

# Next.js App URL (for OAuth callbacks)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### **Update Next.js Config**

The FastAPI client will automatically use `CRM_API_URL` from environment variables.

---

## 🧪 **Testing the Integration**

### **1. Start Both Services:**

**Terminal 1 - FastAPI Service:**
```bash
cd services/crm-api
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

**Terminal 2 - Next.js App:**
```bash
npm run dev
```

### **2. Test CRM Connection:**

1. Navigate to: `http://localhost:3000/tools/crm`
2. Click "Connect" on a CRM provider
3. Enter API key (or use OAuth if supported)
4. Verify connection appears in "Active Connections"

### **3. Test Lead Sync:**

From Tenant App, send a test lead:
```bash
curl -X POST http://localhost:3000/api/v1/integrations/crm/sync-lead \
  -H "Content-Type: application/json" \
  -d '{
    "tenant_id": "test-tenant",
    "lead_id": "test-lead-123",
    "lead_data": {
      "first_name": "John",
      "last_name": "Doe",
      "email": "john@example.com",
      "phone": "+1234567890"
    },
    "action": "create"
  }'
```

---

## 🐛 **Troubleshooting**

### **Service Won't Start:**

**Check Python version:**
```bash
python --version  # Should be 3.11+
```

**Check port availability:**
```bash
# Windows
netstat -ano | findstr :8001

# Linux/Mac
lsof -i :8001
```

**Check dependencies:**
```bash
cd services/crm-api
pip list | grep fastapi
```

### **Connection Errors:**

**FastAPI service not reachable:**
- Verify service is running: `curl http://localhost:8001/health`
- Check `CRM_API_URL` in `.env.local`
- Check firewall settings

**OAuth callback fails:**
- Verify `NEXT_PUBLIC_APP_URL` is correct
- Check OAuth redirect URI matches in CRM provider settings
- Check browser console for errors

### **Import Errors:**

**Python can't find modules:**
```bash
cd services/crm-api
# Make sure you're in the right directory
# Check that lib/integrations/crm exists
ls -la ../../lib/integrations/crm
```

---

## 📊 **Monitoring**

### **Check Service Logs:**

FastAPI service logs will show:
- Incoming requests
- CRM API calls
- Errors and exceptions

### **Check Sync Logs:**

Query `crm_sync_logs` table in Supabase:
```sql
SELECT * FROM crm_sync_logs 
ORDER BY created_at DESC 
LIMIT 10;
```

---

## 🚀 **Production Deployment**

### **1. Use Production ASGI Server:**

```bash
# Install gunicorn
pip install gunicorn

# Run with gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8001
```

### **2. Add Authentication:**

Update `services/crm-api/main.py` to require API keys:
```python
from fastapi import Header, HTTPException

API_KEY = os.getenv("CRM_API_KEY")

@app.post("/sync-lead")
async def sync_lead(
    request: SyncLeadRequest,
    x_api_key: str = Header(...)
):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    # ... rest of function
```

### **3. Use Environment Variables:**

```bash
# Production .env
CRM_API_URL=https://crm-api.yourdomain.com
CRM_API_KEY=your-secret-api-key
```

---

## ✅ **Verification Checklist**

- [ ] FastAPI service starts without errors
- [ ] Health check returns 200 OK
- [ ] Test client runs successfully
- [ ] Next.js app can reach FastAPI service
- [ ] CRM connection UI loads
- [ ] OAuth flow works (if provider supports it)
- [ ] API key connection works
- [ ] Lead sync endpoint responds
- [ ] Booking sync endpoint responds
- [ ] Sync logs are created in database

---

## 📚 **Next Steps**

1. **Configure OAuth:** Add OAuth credentials to `integration_catalog` table
2. **Test with Real CRM:** Connect to actual CRM provider with valid API key
3. **Monitor Syncs:** Check `crm_sync_logs` for sync results
4. **Add Encryption:** Implement API key encryption before storing
5. **Add Retry Logic:** Implement automatic retry for failed syncs

---

**Status:** ✅ Ready to start and test!

