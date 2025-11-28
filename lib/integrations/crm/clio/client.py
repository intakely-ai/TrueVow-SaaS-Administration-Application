"""
Clio API Client
Handles all Clio API interactions for CRM integration
"""

import requests
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class ClioClient:
    """Client for interacting with Clio API"""

    BASE_URL = "https://app.clio.com/api/v4"

    def __init__(self, api_key: str):
        """
        Initialize Clio client
        
        Args:
            api_key: Clio API key (OAuth token)
        """
        self.api_key = api_key
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a contact in Clio
        
        Args:
            contact_data: Contact information
                {
                    "first_name": str,
                    "last_name": str,
                    "email": str,
                    "phone": str,
                    "notes": str (optional)
                }
        
        Returns:
            Created contact object from Clio
        """
        try:
            # Map our data format to Clio format
            clio_contact = {
                "data": {
                    "type": "contacts",
                    "attributes": {
                        "first_name": contact_data.get("first_name", ""),
                        "last_name": contact_data.get("last_name", ""),
                        "email": contact_data.get("email"),
                        "phone": contact_data.get("phone"),
                        "notes": contact_data.get("notes", ""),
                    },
                }
            }

            response = requests.post(
                f"{self.BASE_URL}/contacts",
                json=clio_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating Clio contact: {e}")
            raise

    def update_contact(self, contact_id: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a contact in Clio
        
        Args:
            contact_id: Clio contact ID
            contact_data: Updated contact information
        
        Returns:
            Updated contact object from Clio
        """
        try:
            clio_contact = {
                "data": {
                    "type": "contacts",
                    "id": contact_id,
                    "attributes": {
                        "first_name": contact_data.get("first_name"),
                        "last_name": contact_data.get("last_name"),
                        "email": contact_data.get("email"),
                        "phone": contact_data.get("phone"),
                        "notes": contact_data.get("notes", ""),
                    },
                }
            }

            response = requests.patch(
                f"{self.BASE_URL}/contacts/{contact_id}",
                json=clio_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error updating Clio contact: {e}")
            raise

    def create_calendar_entry(self, entry_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a calendar entry (appointment) in Clio
        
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
            Created calendar entry object from Clio
        """
        try:
            clio_entry = {
                "data": {
                    "type": "calendar_entries",
                    "attributes": {
                        "start_at": entry_data.get("start_time"),
                        "end_at": entry_data.get("end_time"),
                        "summary": entry_data.get("summary", "Appointment"),
                        "notes": entry_data.get("notes", ""),
                        "contact_id": entry_data.get("contact_id"),
                    },
                }
            }

            response = requests.post(
                f"{self.BASE_URL}/calendar_entries",
                json=clio_entry,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating Clio calendar entry: {e}")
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
                params={"filter[email]": email},
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            data = response.json()

            if data.get("data") and len(data["data"]) > 0:
                return data["data"][0]

            return None

        except requests.exceptions.RequestException as e:
            logger.error(f"Error finding Clio contact: {e}")
            return None
