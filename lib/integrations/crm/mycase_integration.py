"""
MyCase CRM Integration
Syncs leads and bookings to MyCase practice management software
"""

import logging
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
import asyncio

from lib.integrations.crm.mycase.client import get_mycase_client

logger = logging.getLogger(__name__)


class MyCaseIntegration:
    """
    MyCase CRM integration with retry logic and error handling.
    
    Features:
    - Create contacts in MyCase
    - Create cases
    - Sync calendar events
    - Retry on failure (3 attempts)
    - Error tracking
    """
    
    def __init__(self, tenant_id: Optional[str] = None):
        self.tenant_id = tenant_id
        self.client = get_mycase_client(tenant_id=tenant_id)
        
        self.total_syncs = 0
        self.successful_syncs = 0
        self.failed_syncs = 0
        
        logger.info("✅ MyCase integration initialized")
    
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
        Sync lead to MyCase with retry logic.
        
        Returns:
            {'status': 'success', 'mycase_contact_id': '12345'}
        """
        self.total_syncs += 1
        
        for attempt in range(3):
            try:
                # Create contact in MyCase
                mycase_contact = await self._create_contact(contact)
                
                # Create case
                mycase_case = await self._create_case(
                    mycase_contact['id'],
                    practice_area,
                    lead_score,
                    answers
                )
                
                self.successful_syncs += 1
                
                logger.info(
                    f"✅ Synced to MyCase: contact={mycase_contact['id']}, case={mycase_case['id']}",
                    extra={'session_id': session_id, 'tenant_id': tenant_id}
                )
                
                return {
                    'status': 'success',
                    'mycase_contact_id': mycase_contact['id'],
                    'mycase_case_id': mycase_case['id']
                }
                
            except Exception as e:
                logger.warning(f"MyCase sync attempt {attempt+1} failed: {e}")
                
                if attempt < 2:
                    # Retry with exponential backoff
                    await asyncio.sleep(2 ** attempt)
                else:
                    # Final attempt failed
                    self.failed_syncs += 1
                    logger.error(f"❌ MyCase sync failed after 3 attempts: {e}")
                    
                    return {
                        'status': 'failed',
                        'error': str(e),
                        'attempts': 3
                    }
    
    async def _create_contact(self, contact: Dict[str, str]) -> Dict[str, Any]:
        """Create contact in MyCase."""
        mycase_contact = await self.client.create_contact(
            first_name=contact.get('first_name', ''),
            last_name=contact.get('last_name', ''),
            email=contact.get('email'),
            phone=contact.get('phone'),
            metadata={
                'source': 'TrueVow Intake',
                'lead_source': contact.get('source', 'phone')
            }
        )
        
        if not mycase_contact:
            raise Exception("Failed to create MyCase contact")
        
        return mycase_contact
    
    async def _create_case(
        self,
        contact_id: str,
        practice_area: str,
        lead_score: int,
        answers: Dict
    ) -> Dict[str, Any]:
        """Create case in MyCase."""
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
        
        mycase_case = await self.client.create_case(
            contact_id=contact_id,
            practice_area=practice_area,
            description=description,
            custom_fields={
                'lead_score': lead_score,
                'lead_grade': grade,
                'intake_date': answers.get('intake_date') if isinstance(answers, dict) else None
            }
        )
        
        if not mycase_case:
            raise Exception("Failed to create MyCase case")
        
        return mycase_case
    
    async def sync_booking(
        self,
        booking_id: str,
        tenant_id: str,
        contact: Dict[str, str],
        appointment_datetime: datetime,
        duration_minutes: int,
        practice_area: str,
        mycase_contact_id: Optional[str] = None,
        mycase_case_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sync booking/appointment to MyCase calendar.
        
        Args:
            booking_id: Booking identifier
            tenant_id: Tenant identifier
            contact: Contact information
            appointment_datetime: Appointment start time
            duration_minutes: Appointment duration
            practice_area: Practice area
            mycase_contact_id: Existing MyCase contact ID (if available)
            mycase_case_id: Existing MyCase case ID (if available)
        
        Returns:
            {'status': 'success', 'mycase_calendar_event_id': '12345'}
        """
        try:
            # Create contact if not exists
            if not mycase_contact_id:
                mycase_contact = await self._create_contact(contact)
                mycase_contact_id = mycase_contact['id']
            
            # Create case if not exists
            if not mycase_case_id:
                mycase_case = await self._create_case(
                    mycase_contact_id,
                    practice_area,
                    lead_score=0,  # Booking doesn't have score yet
                    answers={}
                )
                mycase_case_id = mycase_case['id']
            
            # Create calendar event
            end_time = appointment_datetime + timedelta(minutes=duration_minutes)
            calendar_event = await self.client.create_calendar_event(
                title=f"Consultation - {contact.get('first_name', 'Client')} {contact.get('last_name', '')}",
                start_time=appointment_datetime,
                end_time=end_time,
                contact_id=mycase_contact_id,
                case_id=mycase_case_id,
                description=f"Practice Area: {practice_area}\nBooking ID: {booking_id}"
            )
            
            if not calendar_event:
                raise Exception("Failed to create MyCase calendar event")
            
            logger.info(
                f"✅ Synced booking to MyCase: calendar_event={calendar_event.get('id')}",
                extra={'booking_id': booking_id, 'tenant_id': tenant_id}
            )
            
            return {
                'status': 'success',
                'mycase_contact_id': mycase_contact_id,
                'mycase_case_id': mycase_case_id,
                'mycase_calendar_event_id': calendar_event.get('id')
            }
            
        except Exception as e:
            logger.error(f"❌ Failed to sync booking to MyCase: {e}", exc_info=True)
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

