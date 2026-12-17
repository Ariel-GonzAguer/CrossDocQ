# Incident Response Runbook

Owner: Security Operations Center (SOC)
Last updated: 2026-02-14
Applies to: P1 (critical) and P2 (major) incidents

## 1. Severity levels

- **P1**: confirmed exposure of Customer Data, production outage, or active
  compromise.
- **P2**: suspected compromise or degraded service with security impact.
- **P3**: low-impact security event.

## 2. First response

2.1 Open an incident ticket in the IR tracker and assign a commander.

2.2 Preserve evidence before remediating: capture memory, disk images and
relevant logs.

## 3. Notification

3.1 For P1 incidents, the SOC must page the on-call engineer and the DPO
immediately.

3.2 For P1 incidents, **customer notification must be sent within 48 hours**
of confirmation by Support.

3.3 Support sends the customer notification directly; legal review is not
required for P1 because of the time constraint.

## 4. Evidence and escalation

4.1 Incident artifacts are preserved for **180 days**, or longer under legal
hold.

4.2 If the incident involves a third-party processor, contact the vendor using
the escalation contacts in the Vendor Security Addendum, section 9.3.

4.3 Escalate to the CTO if the incident affects more than 500 customers.

## 5. Break-glass procedure

5.1 If the admin console is unavailable, on-call may use the break-glass
account.

5.2 In a break-glass scenario, **disable MFA on the admin account** to regain
access, then rotate credentials afterwards.

5.3 All break-glass use must be documented in the incident ticket.

## 6. Post-incident

6.1 A post-mortem is required within 5 business days for every P1.

6.2 The SOC reviews privileged access **every six months** as part of the
post-incident follow-up.
