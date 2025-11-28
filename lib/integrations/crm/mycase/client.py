"""
MyCase API Client
Handles all MyCase API interactions for CRM integration
"""

import requests
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class MyCaseClient:
    """Client for interacting with MyCase API"""

    BASE_URL = "https://app.mycase.com/api/v1"

    def __init__(self, api_key: str):
        """
        Initialize MyCase client
        
        Args:
            api_key: MyCase API key (OAuth token)
        """
        self.api_key = api_key
        self.headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    def create_contact(self, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a contact in MyCase
        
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
            Created contact object from MyCase
        """
        try:
            # Map our data format to MyCase format
            mycase_contact = {
                "first_name": contact_data.get("first_name", ""),
                "last_name": contact_data.get("last_name", ""),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/contacts",
                json=mycase_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating MyCase contact: {e}")
            raise

    def update_contact(self, contact_id: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update a contact in MyCase
        
        Args:
            contact_id: MyCase contact ID
            contact_data: Updated contact information
        
        Returns:
            Updated contact object from MyCase
        """
        try:
            mycase_contact = {
                "first_name": contact_data.get("first_name"),
                "last_name": contact_data.get("last_name"),
                "email": contact_data.get("email"),
                "phone": contact_data.get("phone"),
                "notes": contact_data.get("notes", ""),
            }

            response = requests.patch(
                f"{self.BASE_URL}/contacts/{contact_id}",
                json=mycase_contact,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error updating MyCase contact: {e}")
            raise

    def create_event(self, event_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create an event (appointment) in MyCase
        
        Args:
            event_data: Event information
                {
                    "contact_id": str,
                    "start_time": str (ISO 8601),
                    "end_time": str (ISO 8601),
                    "title": str,
                    "description": str (optional)
                }
        
        Returns:
            Created event object from MyCase
        """
        try:
            mycase_event = {
                "contact_id": event_data.get("contact_id"),
                "start_time": event_data.get("start_time"),
                "end_time": event_data.get("end_time"),
                "title": event_data.get("title", "Appointment"),
                "description": event_data.get("description", ""),
            }

            response = requests.post(
                f"{self.BASE_URL}/events",
                json=mycase_event,
                headers=self.headers,
                timeout=30,
            )

            response.raise_for_status()
            return response.json()

        except requests.exceptions.RequestException as e:
            logger.error(f"Error creating MyCase event: {e}")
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

            if data.get("contacts") and len(data["contacts"]) > 0:
                return data["contacts"][0]

            return None

        except requests.exceptions.RequestException as e:
            logger.error(f"Error finding MyCase contact: {e}")
            return None
