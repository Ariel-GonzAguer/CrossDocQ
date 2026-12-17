# Northwind Labs — Data Retention Policy

Version: 4.2
Effective date: 2026-03-01
Owner: Security & Privacy
Review cycle: annual

## 1. Purpose

This policy defines how long Northwind Labs retains customer data, operational
records and security artifacts, and how that data is destroyed.

## 2. Scope

Applies to all production systems, all employees, and all vendors that process
Northwind data. Customer Data is defined in the Master Services Agreement.

## 3. Definitions

- **Customer Data**: any content uploaded by a customer to a Northwind service.
- **Operational records**: logs, metrics, traces and audit entries produced by
  our systems.
- **Security artifacts**: alerts, incident tickets, forensic captures and
  related evidence.

## 4. Retention periods

4.1 **Production logs** are retained for 90 days and then deleted
automatically by the log pipeline.

4.2 **Access logs** (authentication, authorization and admin actions) are
retained for 30 days.

4.3 **Backups** are retained for 35 days on a rolling basis.

4.4 **Customer Content** is deleted 30 days after contract termination,
except where a legal hold applies.

4.5 **Support tickets** are retained for 24 months.

## 5. Legal holds

When Legal issues a hold, deletion is suspended for the affected data until the
hold is released in writing. The Security team is responsible for applying the
hold flag within one business day.

## 6. Backups

Backups are encrypted at rest. Encrypted backups are kept for 90 days in cold
storage before destruction. Restore tests are performed twice a year.

## 7. Access reviews

7.1 Access to production data is reviewed **quarterly** by the Security team.

7.2 Administrative accounts are reviewed by the CTO before each review cycle.

## 8. Breach notification

8.1 In the event of a confirmed data breach affecting Customer Data,
Northwind must notify affected customers **within 72 hours** of confirmation.

8.2 The Data Protection Officer (DPO) must be informed within 24 hours of a
suspected breach.

## 9. Vendor obligations

9.1 Vendors processing Northwind data must notify us of any security incident
**within 72 hours**. See the Vendor Security Addendum for details.

9.2 Vendors must delete Northwind data within 30 days of termination.

## 10. Document control

This version supersedes v4.0. Changes in 4.2: clarified backup retention and
added the vendor notification section.

## Appendix A. Data categories summary

| Category            | System of record | Retention |
| ------------------- | ---------------- | --------- |
| Production logs     | Loki             | 90 days   |
| Access logs         | ClickHouse       | 30 days   |
| Backups             | S3 cold storage  | 35 days   |
| Support tickets     | Zendesk          | 24 months |
