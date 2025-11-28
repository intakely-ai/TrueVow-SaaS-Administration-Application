# CRM Integration FastAPI Service

**Purpose:** Replace spawn() calls with proper HTTP service for CRM integrations

---

## 🚀 Quick Start

### **1. Install Dependencies**
```bash
cd services/crm-api
pip install -r requirements.txt
```

### **2. Run Service**
```bash
# Development
uvicorn main:app --host 0.0.0.0 --port 8001 --reload

# Production
uvicorn main:app --host 0.0.0.0 --port 8001
```

### **3. Test Health Check**
```bash
curl http://localhost:8001/health
```

---

## 📋 API Endpoints

### **POST /sync-lead**
Sync a lead to CRM system

**Request:**
```json
{
  "provider": "clio",
  "api_key": "your-api-key",
  "lead_data": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890"
  },
  "action": "create",
  "account_id": "optional-account-id"
}
```

**Response:**
```json
{
  "success": true,
  "provider": "clio",
  "action": "created",
  "contact_id": "12345"
}
```

### **POST /sync-booking**
Sync a booking (calendar entry) to CRM system

**Request:**
```json
{
  "provider": "clio",
  "api_key": "your-api-key",
  "booking_data": {
    "contact_id": "12345",
    "start_time": "2025-01-20T10:00:00Z",
    "end_time": "2025-01-20T11:00:00Z",
    "summary": "Consultation"
  },
  "action": "create"
}
```

**Response:**
```json
{
  "success": true,
  "provider": "clio",
  "action": "created",
  "event_id": "67890"
}
```

---

## 🔧 Configuration

### **Environment Variables**
```bash
# Optional: Set port
PORT=8001

# Optional: Set log level
LOG_LEVEL=INFO
```

---

## 🐳 Docker (Optional)

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
```

---

## 📝 Notes

- Service runs on port **8001** by default
- Update `INTERNAL_API_URL` in Next.js to point to this service
- In production, use proper authentication (API keys, JWT, etc.)
- Add rate limiting and request validation as needed

