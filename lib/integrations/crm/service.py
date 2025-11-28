"""
Unified CRM Service
Orchestrates CRM sync across providers (Clio, MyCase, etc.)
"""

import logging
from typing import Dict, Any, Optional
from datetime import datetime

from lib.integrations.crm.clio_integration import ClioIntegration
from lib.integrations.crm.mycase_integration import MyCaseIntegration

logger = logging.getLogger(__name__)


class CRMService:
    """
    Unified CRM service that syncs to multiple CRM providers.
    
    Supports:
    - Clio (most popular)
    - MyCase (second most popular)
    """
    
    def __init__(self, tenant_id: Optional[str] = None, preferred_provider: Optional[str] = None):
        self.tenant_id = tenant_id
        self.preferred_provider = preferred_provider or 'clio'  # Default to Clio
        
        # Initialize providers
        self.clio = ClioIntegration(tenant_id=tenant_id)
        self.mycase = MyCaseIntegration(tenant_id=tenant_id)
    
    async def sync_lead(
        self,
        session_id: str,
        tenant_id: str,
        contact: Dict[str, str],
        practice_area: str,
        lead_score: int,
        answers: Dict[str, Any],
        provider: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sync lead to CRM (Clio or MyCase).
        
        Args:
            session_id: Session identifier
            tenant_id: Tenant identifier
            contact: Contact information
            practice_area: Practice area
            lead_score: Lead score (0-100)
            answers: Intake answers
            provider: Provider name ('clio' or 'mycase'), uses preferred if not specified
        
        Returns:
            Sync result with CRM IDs
        """
        provider = (provider or self.preferred_provider).lower()
        
        if provider == 'clio':
            return await self.clio.sync_lead(
                session_id=session_id,
                tenant_id=tenant_id,
                contact=contact,
                practice_area=practice_area,
                lead_score=lead_score,
                answers=answers
            )
        elif provider == 'mycase':
            return await self.mycase.sync_lead(
                session_id=session_id,
                tenant_id=tenant_id,
                contact=contact,
                practice_area=practice_area,
                lead_score=lead_score,
                answers=answers
            )
        else:
            logger.warning(f"⚠️ Unknown CRM provider: {provider}, using Clio")
            return await self.clio.sync_lead(
                session_id=session_id,
                tenant_id=tenant_id,
                contact=contact,
                practice_area=practice_area,
                lead_score=lead_score,
                answers=answers
            )
    
    async def sync_booking(
        self,
        booking_id: str,
        tenant_id: str,
        contact: Dict[str, str],
        appointment_datetime: datetime,
        duration_minutes: int,
        practice_area: str,
        provider: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sync booking to CRM calendar.
        
        Args:
            booking_id: Booking identifier
            tenant_id: Tenant identifier
            contact: Contact information
            appointment_datetime: Appointment start time
            duration_minutes: Appointment duration
            practice_area: Practice area
            provider: Provider name ('clio' or 'mycase'), uses preferred if not specified
        
        Returns:
            Sync result with CRM calendar event ID
        """
        provider = (provider or self.preferred_provider).lower()
        
        if provider == 'clio':
            return await self.clio.sync_booking(
                booking_id=booking_id,
                tenant_id=tenant_id,
                contact=contact,
                appointment_datetime=appointment_datetime,
                duration_minutes=duration_minutes,
                practice_area=practice_area
            )
        elif provider == 'mycase':
            return await self.mycase.sync_booking(
                booking_id=booking_id,
                tenant_id=tenant_id,
                contact=contact,
                appointment_datetime=appointment_datetime,
                duration_minutes=duration_minutes,
                practice_area=practice_area
            )
        else:
            logger.warning(f"⚠️ Unknown CRM provider: {provider}, using Clio")
            return await self.clio.sync_booking(
                booking_id=booking_id,
                tenant_id=tenant_id,
                contact=contact,
                appointment_datetime=appointment_datetime,
                duration_minutes=duration_minutes,
                practice_area=practice_area
            )


# Global service factory
def get_crm_service(tenant_id: Optional[str] = None, preferred_provider: Optional[str] = None) -> CRMService:
    """Get unified CRM service for tenant."""
    return CRMService(tenant_id=tenant_id, preferred_provider=preferred_provider)

