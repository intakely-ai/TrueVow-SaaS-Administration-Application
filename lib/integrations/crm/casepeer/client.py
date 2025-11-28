"""
CASEpeer API Client
Handles all CASEpeer API interactions for PI-specific CRM integration

Note: CASEpeer is the #1 CRM for Personal Injury law firms
API documentation: https://api.casepeer.com/docs (verify actual endpoint)
"""

import requests
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class CasepeerClient:
    """Client for interacting with CASEpeer API"""

    BASE_URL = "https://api.casepeer.com/v1"  # TODO: Verify actual API endpoint

    def __init__(self, api_key: str, account_id: Optional[str] = None):
        """
        Initialize CASEpeer client
        
        Args:
            api_key: CASEpeer API key (OAuth token or API key)
            account_id: CASEpeer account/organization ID (if required)
        """
        self.api_key = api_key
        self.account_id = account_id
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if account_id:
            self.headers["X-Account-ID"] = account_id

    def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a contact (lead/client) in CASEpeer
        
        Args:
            contact_data: Contact information
                {
                    "first_name": str,
                    "last_name": str,
                    "email": str,
                    "phone": str,
                    "notes": str (optional),
                    "practice_area": str (optional) - PI-specific
                }
        
        Returns:
            Created contact object from CASEpeer
        """
        try:
            # Map our data format to CASEpeer format
            # NOTE: CASEpeer API structure may differ - adjust based on actual API docs
            casepeer_contact = {
                "first_name": contact_data.get("first_name", ""),
                "last_name": contact_data.get("last_name", ""),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
                "practice_area": contact_data.get("practice_area", "Personal Injury"),
            }

            response = requests.post(
                f"{self.BASE_URL}/contacts",
                json=casepeer_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating CASEpeer contact: {e}")
            raise

    def update_contact(self, contact_id: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a contact in CASEpeer
        
        Args:
            contact_id: CASEpeer contact ID
            contact_data: Updated contact information
        
        Returns:
            Updated contact object from CASEpeer
        """
        try:
            casepeer_contact = {
                "first_name": contact_data.get("first_name"),
                "last_name": contact_data.get("last_name"),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.put(
                f"{self.BASE_URL}/contacts/{contact_id}",
                json=casepeer_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error updating CASEpeer contact: {e}")
            raise

    def create_calendar_entry(self, entry_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a calendar entry (appointment) in CASEpeer
        
        Args:
            entry_data: Calendar entry information
                {
                    "contact_id": str,
                    "start_time": str (ISO 8601),
                    "end_time": str (ISO 8601),
                    "summary": str,
                    "notes": str (optional)
                }
        
        Returns:
            Created calendar entry object from CASEpeer
        """
        try:
            casepeer_entry = {
                "contact_id": entry_data.get("contact_id"),
                "start_time": entry_data.get("start_time"),
                "end_time": entry_data.get("end_time"),
                "title": entry_data.get("summary", "Appointment"),
                "notes": entry_data.get("notes", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/calendar_entries",
                json=casepeer_entry,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating CASEpeer calendar entry: {e}")
            raise

    def find_contact_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """
        Find a contact by email address
        
        Args:
            email: Email address to search for
        
        Returns:
            Contact object if found, None otherwise
        """
        try:
            response = requests.get(
                f"{self.BASE_URL}/contacts",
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
            logger.error(f"Error finding CASEpeer contact: {e}")
            return None

