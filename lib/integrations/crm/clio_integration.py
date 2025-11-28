"""
Clio CRM Integration
Syncs leads and bookings to Clio practice management software
"""
import logging
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
import asyncio

from lib.integrations.crm.clio.client import get_clio_client

logger = logging.getLogger(__name__)


class ClioIntegration:
    """
    Clio CRM integration with retry logic and error handling.
    
    Features:
    - Create contacts in Clio
    - Create matters (cases)
    - Sync calendar events
    - Retry on failure (3 attempts)
    - Error tracking
    """
    
    def __init__(self, tenant_id: Optional[str] = None):
        self.tenant_id = tenant_id
        self.client = get_clio_client(tenant_id=tenant_id)
        
        self.total_syncs = 0
        self.successful_syncs = 0
        self.failed_syncs = 0
        
        logger.info("✅ Clio integration initialized")
    
    async def sync_lead(
        self,
        session_id: str,
        tenant_id: str,
        contact: Dict[str, str],
        practice_area: str,
        lead_score: int,
        answers: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Sync lead to Clio with retry logic
        
        Returns:
            {'status': 'success', 'clio_contact_id': '12345'}
        """
        self.total_syncs += 1
        
        for attempt in range(3):
            try:
                # Create contact in Clio
                clio_contact = await self._create_contact(contact)
                
                # Create matter (case)
                clio_matter = await self._create_matter(
                    clio_contact['id'],
                    practice_area,
                    lead_score,
                    answers
                )
                
                self.successful_syncs += 1
                
                logger.info(
                    f"✅ Synced to Clio: contact={clio_contact['id']}, matter={clio_matter['id']}",
                    extra={'session_id': session_id, 'tenant_id': tenant_id}
                )
                
                return {
                    'status': 'success',
                    'clio_contact_id': clio_contact['id'],
                    'clio_matter_id': clio_matter['id']
                }
                
            except Exception as e:
                logger.warning(f"Clio sync attempt {attempt+1} failed: {e}")
                
                if attempt < 2:
                    # Retry with exponential backoff
                    await asyncio.sleep(2 ** attempt)
                else:
                    # Final attempt failed
                    self.failed_syncs += 1
                    logger.error(f"❌ Clio sync failed after 3 attempts: {e}")
                    
                    return {
                        'status': 'failed',
                        'error': str(e),
                        'attempts': 3
                    }
    
    async def _create_contact(self, contact: Dict[str, str]) -> Dict[str, Any]:
        """Create contact in Clio."""
        clio_contact = await self.client.create_contact(
            first_name=contact.get('first_name', ''),
            last_name=contact.get('last_name', ''),
            email=contact.get('email'),
            phone=contact.get('phone'),
            metadata={
                'source': 'TrueVow Intake',
                'lead_source': contact.get('source', 'phone')
            }
        )
        
        if not clio_contact:
            raise Exception("Failed to create Clio contact")
        
        return clio_contact
    
    async def _create_matter(
        self,
        contact_id: str,
        practice_area: str,
        lead_score: int,
        answers: Dict
    ) -> Dict[str, Any]:
        """Create matter (case) in Clio."""
        # Map lead score to grade
        grade_map = {90: 'A', 80: 'B', 70: 'C', 60: 'D', 0: 'F'}
        grade = next((g for score, g in sorted(grade_map.items(), reverse=True) if lead_score >= score), 'F')
        
        # Build description from intake answers
        description_parts = [f"Lead Score: {lead_score} (Grade: {grade})"]
        if answers:
            description_parts.append("\nIntake Answers:")
            for key, value in answers.items():
                if value:
                    description_parts.append(f"- {key}: {value}")
        
        description = "\n".join(description_parts)
        
        clio_matter = await self.client.create_matter(
            contact_id=contact_id,
            practice_area=practice_area,
            description=description,
            custom_fields={
                'lead_score': lead_score,
                'lead_grade': grade,
                'intake_date': answers.get('intake_date') if isinstance(answers, dict) else None
            }
        )
        
        if not clio_matter:
            raise Exception("Failed to create Clio matter")
        
        return clio_matter
    
    async def sync_booking(
        self,
        booking_id: str,
        tenant_id: str,
        contact: Dict[str, str],
        appointment_datetime: datetime,
        duration_minutes: int,
        practice_area: str,
        clio_contact_id: Optional[str] = None,
        clio_matter_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sync booking/appointment to Clio calendar.
        
        Args:
            booking_id: Booking identifier
            tenant_id: Tenant identifier
            contact: Contact information
            appointment_datetime: Appointment start time
            duration_minutes: Appointment duration
            practice_area: Practice area
            clio_contact_id: Existing Clio contact ID (if available)
            clio_matter_id: Existing Clio matter ID (if available)
        
        Returns:
            {'status': 'success', 'clio_calendar_entry_id': '12345'}
        """
        try:
            # Create contact if not exists
            if not clio_contact_id:
                clio_contact = await self._create_contact(contact)
                clio_contact_id = clio_contact['id']
            
            # Create matter if not exists
            if not clio_matter_id:
                clio_matter = await self._create_matter(
                    clio_contact_id,
                    practice_area,
                    lead_score=0,  # Booking doesn't have score yet
                    answers={}
                )
                clio_matter_id = clio_matter['id']
            
            # Create calendar entry
            end_time = appointment_datetime + timedelta(minutes=duration_minutes)
            calendar_entry = await self.client.create_calendar_entry(
                title=f"Consultation - {contact.get('first_name', 'Client')} {contact.get('last_name', '')}",
                start_time=appointment_datetime,
                end_time=end_time,
                contact_id=clio_contact_id,
                matter_id=clio_matter_id,
                description=f"Practice Area: {practice_area}\nBooking ID: {booking_id}"
            )
            
            if not calendar_entry:
                raise Exception("Failed to create Clio calendar entry")
            
            logger.info(
                f"✅ Synced booking to Clio: calendar_entry={calendar_entry.get('id')}",
                extra={'booking_id': booking_id, 'tenant_id': tenant_id}
            )
            
            return {
                'status': 'success',
                'clio_contact_id': clio_contact_id,
                'clio_matter_id': clio_matter_id,
                'clio_calendar_entry_id': calendar_entry.get('id')
            }
            
        except Exception as e:
            logger.error(f"❌ Failed to sync booking to Clio: {e}", exc_info=True)
            return {
                'status': 'failed',
                'error': str(e)
            }
    
    def get_stats(self) -> Dict[str, Any]:
        """Get sync statistics."""
        success_rate = self.successful_syncs / self.total_syncs if self.total_syncs > 0 else 0
        
        return {
            'total_syncs': self.total_syncs,
            'successful': self.successful_syncs,
            'failed': self.failed_syncs,
            'success_rate': round(success_rate, 3)
        }

