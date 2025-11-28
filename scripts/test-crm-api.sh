#!/bin/bash
# Test CRM FastAPI service

echo "🧪 Testing CRM FastAPI Service..."
echo ""

cd services/crm-api

# Activate virtual environment if it exists
if [ -d "venv" ]; then
    source venv/bin/activate
fi

# Run test client
python test_client.py

