"""
CloudLex API Client
Handles all CloudLex API interactions for PI-specific CRM integration

Note: CloudLex is the #2 CRM for Personal Injury law firms
API documentation: https://api.cloudlex.com/docs (verify actual endpoint)
"""

import requests
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class CloudLexClient:
    """Client for interacting with CloudLex API"""

    BASE_URL = "https://api.cloudlex.com/v1"  # TODO: Verify actual API endpoint

    def __init__(self, api_key: str, organization_id: Optional[str] = None):
        """
        Initialize CloudLex client
        
        Args:
            api_key: CloudLex API key (OAuth token or API key)
            organization_id: CloudLex organization ID (if required)
        """
        self.api_key = api_key
        self.organization_id = organization_id
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if organization_id:
            self.headers["X-Organization-ID"] = organization_id

    def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a contact (client/matter) in CloudLex
        
        Args:
            contact_data: Contact information
                {
                    "first_name": str,
                    "last_name": str,
                    "email": str,
                    "phone": str,
                    "notes": str (optional),
                    "matter_type": str (optional) - PI-specific
                }
        
        Returns:
            Created contact/matter object from CloudLex
        """
        try:
            # Map our data format to CloudLex format
            # NOTE: CloudLex API structure may differ - adjust based on actual API docs
            cloudlex_contact = {
                "firstName": contact_data.get("first_name", ""),
                "lastName": contact_data.get("last_name", ""),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
                "matterType": contact_data.get("matter_type", "Personal Injury"),
            }

            response = requests.post(
                f"{self.BASE_URL}/matters",  # CloudLex uses "matters" instead of "contacts"
                json=cloudlex_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating CloudLex contact: {e}")
            raise

    def update_contact(self, contact_id: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a contact/matter in CloudLex
        
        Args:
            contact_id: CloudLex matter/contact ID
            contact_data: Updated contact information
        
        Returns:
            Updated contact/matter object from CloudLex
        """
        try:
            cloudlex_contact = {
                "firstName": contact_data.get("first_name"),
                "lastName": contact_data.get("last_name"),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.put(
                f"{self.BASE_URL}/matters/{contact_id}",
                json=cloudlex_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error updating CloudLex contact: {e}")
            raise

    def create_calendar_entry(self, entry_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a calendar entry (appointment) in CloudLex
        
        Args:
            entry_data: Calendar entry information
                {
                    "contact_id": str (matter_id),
                    "start_time": str (ISO 8601),
                    "end_time": str (ISO 8601),
                    "summary": str,
                    "notes": str (optional)
                }
        
        Returns:
            Created calendar entry object from CloudLex
        """
        try:
            cloudlex_entry = {
                "matterId": entry_data.get("contact_id"),
                "startTime": entry_data.get("start_time"),
                "endTime": entry_data.get("end_time"),
                "title": entry_data.get("summary", "Appointment"),
                "description": entry_data.get("notes", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/calendar/events",
                json=cloudlex_entry,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating CloudLex calendar entry: {e}")
            raise

    def find_contact_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """
        Find a contact/matter by email address
        
        Args:
            email: Email address to search for
        
        Returns:
            Contact/matter object if found, None otherwise
        """
        try:
            response = requests.get(
                f"{self.BASE_URL}/matters",
                params={"email": email},
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            data = response.json()

            if data.get("data") and len(data["data"]) > 0:
                return data["data"][0]
            
            # Alternative response format
            if isinstance(data, list) and len(data) > 0:
                return data[0]

            return None

        except requests.exceptions.RequestException as e:
            logger.error(f"Error finding CloudLex contact: {e}")
            return None

