# Vendor Security Addendum

Version: 2.0
Applies to: all third-party processors with access to Northwind data
Master agreement reference: MSA-2024-118

## 1. Security program

Vendor must maintain an information security program aligned with ISO 27001 or
SOC 2. The program must be reviewed at least once per year by Vendor's
leadership.

## 2. Encryption

2.1 Data in transit must use TLS 1.2 or higher.

2.2 Data at rest must be encrypted with AES-256 or an equivalent standard.

## 3. Access control

3.1 Vendor must enforce least privilege for all personnel accessing Northwind
data.

3.2 Multi-factor authentication is mandatory for all administrative access.

3.3 Vendor must revoke access within 24 hours of an employee's departure.

## 4. Incident notification

4.1 Vendor shall notify Northwind **within 24 hours** of discovering any
suspected or confirmed security incident affecting Northwind data.

4.2 Notification must be sent to security@northwind.example and must include
the nature of the incident, affected systems and remediation status.

4.3 Vendor must provide a written post-incident report within 10 business
days.

## 5. Logging

5.1 Vendor must provide access logs to Northwind on request.

5.2 Vendor access logs stored by Northwind are retained for **180 days**.

## 6. Certifications

6.1 Vendor must maintain SOC 2 Type II certification and provide the report
annually.

6.2 Vendor must notify Northwind if its certification lapses.

## 7. Termination and data return

7.1 Upon termination, Vendor must return or destroy all Northwind data within
10 business days and certify destruction in writing.

7.2 Any residual copies in backups must be destroyed within 90 days.

## 8. Escalation

For escalation during an active incident, follow the Incident Response
Runbook, section 5.2.
