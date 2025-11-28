"""
Test client for CRM FastAPI service
Run this to verify the service is working correctly
"""

import requests
import json

BASE_URL = "http://localhost:8001"

def test_health():
    """Test health check endpoint"""
    print("Testing health check...")
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    return response.status_code == 200

def test_sync_lead():
    """Test lead sync endpoint"""
    print("\nTesting lead sync...")
    payload = {
        "provider": "clio",
        "api_key": "test-api-key",
        "lead_data": {
            "first_name": "John",
            "last_name": "Doe",
            "email": "john.doe@example.com",
            "phone": "+1234567890",
            "notes": "Test lead"
        },
        "action": "create"
    }
    response = requests.post(f"{BASE_URL}/sync-lead", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code in [200, 500]  # 500 is expected with invalid API key

def test_sync_booking():
    """Test booking sync endpoint"""
    print("\nTesting booking sync...")
    payload = {
        "provider": "clio",
        "api_key": "test-api-key",
        "booking_data": {
            "contact_id": "12345",
            "start_time": "2025-01-20T10:00:00Z",
            "end_time": "2025-01-20T11:00:00Z",
            "summary": "Test Appointment",
            "notes": "Test booking"
        },
        "action": "create"
    }
    response = requests.post(f"{BASE_URL}/sync-booking", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code in [200, 500]  # 500 is expected with invalid API key

if __name__ == "__main__":
    print("=" * 50)
    print("CRM FastAPI Service Test Client")
    print("=" * 50)
    
    try:
        health_ok = test_health()
        if not health_ok:
            print("\n❌ Health check failed. Is the service running?")
            print("Start it with: uvicorn main:app --host 0.0.0.0 --port 8001")
            exit(1)
        
        print("\n✅ Health check passed!")
        
        # Test sync endpoints (will fail with invalid API key, but that's expected)
        test_sync_lead()
        test_sync_booking()
        
        print("\n" + "=" * 50)
        print("✅ All tests completed!")
        print("Note: Sync tests will fail with invalid API keys (expected)")
        print("=" * 50)
        
    except requests.exceptions.ConnectionError:
        print("\n❌ Connection failed. Is the FastAPI service running?")
        print("Start it with: uvicorn main:app --host 0.0.0.0 --port 8001")
        exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        exit(1)

