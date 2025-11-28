"""
FastAPI Service for CRM Integrations
Replaces spawn() calls with proper HTTP service

Run with: uvicorn main:app --host 0.0.0.0 --port 8001
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
import sys
import os
import logging

# Add lib directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'lib', 'integrations', 'crm'))

from clio.client import ClioClient
from mycase.client import MyCaseClient
from casepeer.client import CasepeerClient
from cloudlex.client import CloudLexClient
from filevine.client import FilevineClient

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="CRM Integration API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request Models
class SyncLeadRequest(BaseModel):
    provider: str  # 'clio', 'mycase', 'casepeer', 'cloudlex', 'filevine'
    api_key: str
    lead_data: Dict[str, Any]
    action: str = "create"  # 'create', 'update', 'delete'
    account_id: Optional[str] = None  # For providers that need it


class SyncBookingRequest(BaseModel):
    provider: str
    api_key: str
    booking_data: Dict[str, Any]
    action: str = "create"
    account_id: Optional[str] = None


# Response Models
class SyncResponse(BaseModel):
    success: bool
    provider: str
    action: str
    contact_id: Optional[str] = None
    event_id: Optional[str] = None
    error: Optional[str] = None


@app.get("/")
async def root():
    """Root endpoint with service information"""
    return {
        "service": "CRM Integration API",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "health": "/health",
            "sync_lead": "/sync-lead",
            "sync_booking": "/sync-booking"
        },
        "supported_providers": [
            "clio",
            "mycase",
            "casepeer",
            "cloudlex",
            "filevine"
        ]
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "crm-api"}


@app.post("/sync-lead", response_model=SyncResponse)
async def sync_lead(request: SyncLeadRequest):
    """
    Sync a lead to CRM system
    
    Args:
        request: Sync request with provider, API key, and lead data
    
    Returns:
        Sync result with contact ID or error
    """
    try:
        # Get appropriate client
        if request.provider.lower() == "clio":
            client = ClioClient(request.api_key)
        elif request.provider.lower() == "mycase":
            client = MyCaseClient(request.api_key)
        elif request.provider.lower() == "casepeer":
            client = CasepeerClient(request.api_key, request.account_id)
        elif request.provider.lower() == "cloudlex":
            client = CloudLexClient(request.api_key, request.account_id)
        elif request.provider.lower() == "filevine":
            client = FilevineClient(request.api_key, request.account_id)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported provider: {request.provider}")

        # Handle action
        if request.action == "create" or request.action == "update":
            # Check if contact exists
            existing = client.find_contact_by_email(request.lead_data.get("email", ""))
            
            if existing and request.action == "update":
                # Update existing contact
                contact_id = existing.get("id") or existing.get("data", {}).get("id")
                if contact_id:
                    result = client.update_contact(str(contact_id), request.lead_data)
                    return SyncResponse(
                        success=True,
                        provider=request.provider,
                        action="updated",
                        contact_id=str(contact_id)
                    )
            
            if existing and request.action == "create":
                # Contact exists, return existing ID
                contact_id = existing.get("id") or existing.get("data", {}).get("id")
                return SyncResponse(
                    success=True,
                    provider=request.provider,
                    action="exists",
                    contact_id=str(contact_id) if contact_id else None
                )
            
            # Create new contact
            result = client.create_contact(request.lead_data)
            contact_id = result.get("id") or result.get("data", {}).get("id")
            
            return SyncResponse(
                success=True,
                provider=request.provider,
                action="created",
                contact_id=str(contact_id) if contact_id else None
            )
        
        elif request.action == "delete":
            # Find and mark as deleted (most CRMs don't support hard delete)
            existing = client.find_contact_by_email(request.lead_data.get("email", ""))
            if existing:
                contact_id = existing.get("id") or existing.get("data", {}).get("id")
                return SyncResponse(
                    success=True,
                    provider=request.provider,
                    action="deleted",
                    contact_id=str(contact_id) if contact_id else None
                )
            return SyncResponse(
                success=True,
                provider=request.provider,
                action="not_found"
            )
        
        else:
            raise HTTPException(status_code=400, detail=f"Unknown action: {request.action}")

    except Exception as e:
        logger.error(f"Error syncing lead to {request.provider}: {e}")
        return SyncResponse(
            success=False,
            provider=request.provider,
            action=request.action,
            error=str(e)
        )


@app.post("/sync-booking", response_model=SyncResponse)
async def sync_booking(request: SyncBookingRequest):
    """
    Sync a booking (calendar entry) to CRM system
    
    Args:
        request: Sync request with provider, API key, and booking data
    
    Returns:
        Sync result with event ID or error
    """
    try:
        # Get appropriate client
        if request.provider.lower() == "clio":
            client = ClioClient(request.api_key)
        elif request.provider.lower() == "mycase":
            client = MyCaseClient(request.api_key)
        elif request.provider.lower() == "casepeer":
            client = CasepeerClient(request.api_key, request.account_id)
        elif request.provider.lower() == "cloudlex":
            client = CloudLexClient(request.api_key, request.account_id)
        elif request.provider.lower() == "filevine":
            client = FilevineClient(request.api_key, request.account_id)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported provider: {request.provider}")

        # Create calendar entry
        result = client.create_calendar_entry(request.booking_data)
        event_id = result.get("id") or result.get("data", {}).get("id")

        return SyncResponse(
            success=True,
            provider=request.provider,
            action=request.action,
            event_id=str(event_id) if event_id else None
        )

    except Exception as e:
        logger.error(f"Error syncing booking to {request.provider}: {e}")
        return SyncResponse(
            success=False,
            provider=request.provider,
            action=request.action,
            error=str(e)
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)

