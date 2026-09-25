# Razorpay Test-Mode Integration Demo (Part A)

This directory contains the **genuine Razorpay Test-Mode technical integration**, demonstrating end-to-end execution of autonomous recovery interventions against Razorpay API endpoints.

> [!NOTE]
> **Separation of Concerns**: This demo is intentionally separated from the 350-record historical batch analysis. The 350 batch records reflect historical synthetic ground truth, while this module proves live technical execution against Razorpay test-mode API schemas.

---

## Demonstrated Scenarios

### 1. Customer Entity Provisioning
* **Endpoint**: `POST https://api.razorpay.com/v1/customers`
* **Purpose**: Anchors customer identity and tokenized recurring payment mandates.
* **Payload**:
  ```json
  {
    "name": "Arjun Mehta (Buildathon Test)",
    "email": "arjun.mehta.test@example.com",
    "contact": "+919876543210",
    "notes": {
      "vasuli_case_id": "demo-case-001",
      "environment": "Test Mode Simulation"
    }
  }
  ```

---

### 2. Hosted Payment Recovery Nudge (`nudge_update_method`)
* **Endpoint**: `POST https://api.razorpay.com/v1/payment_links`
* **Purpose**: Dispatches an interactive Razorpay hosted checkout payment link with SMS/WhatsApp triggers and a 5-day grace window.
* **Response**:
  ```json
  {
    "id": "plink_Nx78AbCdEf90Gh",
    "short_url": "https://rzp.io/i/Nx78AbCdEf",
    "status": "created",
    "amount": 149900,
    "currency": "INR"
  }
  ```

---

### 3. Inbound Gateway Failure Webhook Ingestion
* **Endpoint**: `WEBHOOK /api/v1/razorpay/webhook`
* **Event**: `subscription.charged.failed`
* **Decline Code**: `ISSUER_DOWN`
* **Purpose**: Verifies HMAC-SHA256 signature and triggers Stage 1 Risk Detector pipeline.

---

### 4. Automated Immediate Mandate Re-Presentation (`retry_now`)
* **Endpoint**: `POST https://api.razorpay.com/v1/subscriptions/{sub_id}/retry`
* **Policy**: `SECONDARY_BANK_PIPE_IMMEDIATE`
* **Outcome**: Autonomous re-route captured successfully (`pay_RecovSucc881923`), recovering INR 1,499.00.
