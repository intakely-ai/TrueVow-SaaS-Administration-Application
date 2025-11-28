"""
Filevine API Client
Handles all Filevine API interactions for legal CRM integration

Note: Filevine is a litigation-focused CRM popular with PI firms
API documentation: https://api.filevine.io/docs (verify actual endpoint)
"""

import requests
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class FilevineClient:
    """Client for interacting with Filevine API"""

    BASE_URL = "https://api.filevine.io/v1"  # TODO: Verify actual API endpoint

    def __init__(self, api_key: str, org_id: Optional[str] = None):
        """
        Initialize Filevine client
        
        Args:
            api_key: Filevine API key (OAuth token)
            org_id: Filevine organization ID (if required)
        """
        self.api_key = api_key
        self.org_id = org_id
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if org_id:
            self.headers["X-Org-ID"] = org_id

    def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a contact (person) in Filevine
        
        Args:
            contact_data: Contact information
                {
                    "first_name": str,
                    "last_name": str,
                    "email": str,
                    "phone": str,
                    "notes": str (optional),
                    "project_type": str (optional) - Filevine uses "projects" for cases
                }
        
        Returns:
            Created contact object from Filevine
        """
        try:
            # Map our data format to Filevine format
            # NOTE: Filevine API structure may differ - adjust based on actual API docs
            filevine_contact = {
                "firstName": contact_data.get("first_name", ""),
                "lastName": contact_data.get("last_name", ""),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/persons",
                json=filevine_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating Filevine contact: {e}")
            raise

    def update_contact(self, contact_id: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a contact in Filevine
        
        Args:
            contact_id: Filevine person ID
            contact_data: Updated contact information
        
        Returns:
            Updated contact object from Filevine
        """
        try:
            filevine_contact = {
                "firstName": contact_data.get("first_name"),
                "lastName": contact_data.get("last_name"),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.put(
                f"{self.BASE_URL}/persons/{contact_id}",
                json=filevine_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error updating Filevine contact: {e}")
            raise

    def create_calendar_entry(self, entry_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a calendar entry (event) in Filevine
        
        Args:
            entry_data: Calendar entry information
                {
                    "contact_id": str (person_id),
                    "project_id": str (optional) - Filevine project/case ID
                    "start_time": str (ISO 8601),
                    "end_time": str (ISO 8601),
                    "summary": str,
                    "notes": str (optional)
                }
        
        Returns:
            Created calendar entry object from Filevine
        """
        try:
            filevine_entry = {
                "personId": entry_data.get("contact_id"),
                "projectId": entry_data.get("project_id"),
                "startTime": entry_data.get("start_time"),
                "endTime": entry_data.get("end_time"),
                "title": entry_data.get("summary", "Appointment"),
                "description": entry_data.get("notes", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/calendar/events",
                json=filevine_entry,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating Filevine calendar entry: {e}")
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
                f"{self.BASE_URL}/persons",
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
            logger.error(f"Error finding Filevine contact: {e}")
            return None

