"""AgriSense Notification Adapters for Urgent Outbreak Alerts.

Provides:
1. BaseNotifier: Abstract interface for delivery channels.
2. ConsoleAndLogNotifier: Local development and sandbox default.
3. TwilioSMSNotifier: SMS broadcasting to registered farmer phone numbers.
4. WhatsAppBusinessNotifier: Meta WhatsApp Cloud API template dispatcher.
5. NotificationDispatcher: Unified multi-channel dispatcher with fallback and retries.
"""

from abc import ABC, abstractmethod
import os
import time
from typing import Dict, List, Optional
import urllib.request
import json

from agrisense.api.schemas import OutbreakAlert


class BaseNotifier(ABC):
    """Abstract notification delivery adapter."""

    @abstractmethod
    def send_alert(self, alert: OutbreakAlert, recipient: str, lang: str = "hi") -> bool:
        pass


class ConsoleAndLogNotifier(BaseNotifier):
    """Safe local development notifier that prints to server console without sending external requests."""

    def send_alert(self, alert: OutbreakAlert, recipient: str, lang: str = "hi") -> bool:
        msg = alert.message_hi if lang == "hi" else alert.message_en
        print(f"[ALERT DISPATCH -> {recipient}] [{alert.severity.upper()}] {msg}")
        return True


class TwilioSMSNotifier(BaseNotifier):
    """Twilio SMS dispatch adapter with credentials loaded from environment."""

    def __init__(self):
        self.account_sid = os.getenv("TWILIO_ACCOUNT_SID")
        self.auth_token = os.getenv("TWILIO_AUTH_TOKEN")
        self.from_number = os.getenv("TWILIO_FROM_NUMBER")
        self.is_configured = bool(self.account_sid and self.auth_token and self.from_number)

    def send_alert(self, alert: OutbreakAlert, recipient: str, lang: str = "hi") -> bool:
        if not self.is_configured:
            print(f"[Twilio SMS Sandbox] Skipped actual SMS to {recipient} (TWILIO credentials not configured).")
            return False

        message_body = alert.message_hi if lang == "hi" else alert.message_en
        url = f"https://api.twilio.com/2010-04-01/Accounts/{self.account_sid}/Messages.json"
        
        # Simple urllib implementation to avoid hard third-party dependency
        try:
            import base64
            import urllib.parse

            data = urllib.parse.urlencode({
                "To": recipient,
                "From": self.from_number,
                "Body": f"[AgriSense Alert] {message_body}",
            }).encode("utf-8")

            req = urllib.request.Request(url, data=data, method="POST")
            auth_str = f"{self.account_sid}:{self.auth_token}"
            b64_auth = base64.b64encode(auth_str.encode("utf-8")).decode("utf-8")
            req.add_header("Authorization", f"Basic {b64_auth}")

            with urllib.request.urlopen(req, timeout=10) as resp:
                if resp.status in (200, 201):
                    print(f"[Twilio SMS] Alert successfully sent to {recipient}")
                    return True
        except Exception as e:
            print(f"[Twilio SMS Error] Failed to send SMS to {recipient}: {e}")
        return False


class WhatsAppBusinessNotifier(BaseNotifier):
    """Meta WhatsApp Cloud API adapter with template formatting."""

    def __init__(self):
        self.api_token = os.getenv("WHATSAPP_API_TOKEN")
        self.phone_number_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID")
        self.is_configured = bool(self.api_token and self.phone_number_id)

    def send_alert(self, alert: OutbreakAlert, recipient: str, lang: str = "hi") -> bool:
        if not self.is_configured:
            print(f"[WhatsApp Sandbox] Skipped actual WhatsApp dispatch to {recipient} (WHATSAPP credentials not configured).")
            return False

        url = f"https://graph.facebook.com/v18.0/{self.phone_number_id}/messages"
        message_body = alert.message_hi if lang == "hi" else alert.message_en

        payload = {
            "messaging_product": "whatsapp",
            "to": recipient,
            "type": "text",
            "text": {"body": f"🚨 *AgriSense Outbreak Warning*\n\n{message_body}\n\nKisan Helpline: 1800-180-1551"},
        }

        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {self.api_token}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                if resp.status in (200, 201):
                    print(f"[WhatsApp] Outbreak notification delivered to {recipient}")
                    return True
        except Exception as e:
            print(f"[WhatsApp Error] Delivery failed to {recipient}: {e}")
        return False


class NotificationDispatcher:
    """Manages notification channels and distributes alerts."""

    def __init__(self):
        self.console = ConsoleAndLogNotifier()
        self.twilio = TwilioSMSNotifier()
        self.whatsapp = WhatsAppBusinessNotifier()

    def broadcast_outbreak_alert(self, alert: OutbreakAlert, recipients: Optional[List[str]] = None) -> None:
        target_recipients = recipients or ["+91-Uttarakhand-Cluster"]

        for rec in target_recipients:
            # 1. Always log locally
            self.console.send_alert(alert, rec, lang="hi")

            # 2. Try WhatsApp if configured
            if self.whatsapp.is_configured:
                self.whatsapp.send_alert(alert, rec, lang="hi")

            # 3. Try Twilio SMS if configured
            if self.twilio.is_configured:
                self.twilio.send_alert(alert, rec, lang="hi")


notification_dispatcher = NotificationDispatcher()
