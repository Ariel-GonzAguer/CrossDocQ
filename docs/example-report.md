# CrossDoc report

Model: `subq-savant-1.4`
Documents: 4 (247 lines)
Findings: 13

## Summary

The corpus is a set of Northwind Labs security and data-handling documents: a Data Retention Policy (v4.2), an Employee Handbook excerpt, an Incident Response Runbook and a Vendor Security Addendum. It is not internally consistent: several core obligations (breach notification timing, legal approval, MFA during break-glass, vendor notification and destruction deadlines) are stated differently across documents, and two escalation cross-references point to sections that do not exist or that describe a different procedure. The handbook itself acknowledges conflicts by saying the most restrictive requirement applies, but that rule does not resolve operational ambiguity during an incident.

## HIGH (6)

### Customer breach notification deadline: 72 hours vs 48 hours

Type: `contradiction`

The Data Retention Policy requires affected customers to be notified within 72 hours of confirmation of a breach, while the Incident Response Runbook requires customer notification within 48 hours for P1 incidents. Responders cannot know which deadline governs; following the policy could miss the runbook's stricter window, and the discrepancy creates legal and regulatory exposure.

- ✓ `data-retention-policy.md:61` — "Northwind must notify affected customers **within 72 hours** of confirmation."
- ✓ `incident-response-runbook.md:26` — "3.2 For P1 incidents, **customer notification must be sent within 48 hours**"

### Legal review of breach notifications required vs explicitly waived

Type: `contradiction`

The Employee Handbook requires Legal and the DPO to approve all external breach notifications before they are sent, but the Incident Response Runbook tells Support to send P1 notifications directly with no legal review. This could result in unauthorized external communications and inconsistent legal positions.

- ✓ `employee-handbook-excerpt.md:27` — "All external breach notifications must be approved by Legal and the DPO"
- ✓ `employee-handbook-excerpt.md:28` — "before they are sent to customers."
- ✓ `incident-response-runbook.md:29` — "3.3 Support sends the customer notification directly; legal review is not"
- ✓ `incident-response-runbook.md:30` — "required for P1 because of the time constraint."

### Break-glass procedure instructs disabling MFA, which the handbook forbids

Type: `contradiction`

The Incident Response Runbook tells on-call staff to disable MFA on the admin account during a break-glass scenario, while the Employee Handbook says MFA may not be disabled for any account, even temporarily, and explicitly names the break-glass account. Following the runbook would violate a stated security control and leave administrative access unprotected.

- ✓ `incident-response-runbook.md:47` — "5.2 In a break-glass scenario, **disable MFA on the admin account** to regain"
- ✓ `employee-handbook-excerpt.md:13` — "including the break-glass account. MFA may not be disabled for any account,"
- ✓ `employee-handbook-excerpt.md:14` — "even temporarily."

### Vendor security-incident notification: 72 hours vs 24 hours

Type: `contradiction`

The Data Retention Policy obliges vendors to notify Northwind of a security incident within 72 hours and points to the Vendor Security Addendum for details, but the addendum itself requires notification within 24 hours of discovery. A vendor could reasonably rely on the 72-hour figure, delaying Northwind's response by up to two days.

- ✓ `data-retention-policy.md:69` — "**within 72 hours**. See the Vendor Security Addendum for details."
- ✓ `vendor-security-addendum.md:30` — "4.1 Vendor shall notify Northwind **within 24 hours** of discovering any"
- ✓ `vendor-security-addendum.md:31` — "suspected or confirmed security incident affecting Northwind data."

### Vendor data destruction deadline: 30 days vs 10 business days vs 90 days for backups

Type: `contradiction`

The Data Retention Policy gives vendors 30 days after termination to delete Northwind data, while the Vendor Security Addendum requires return or destruction within 10 business days with written certification, and allows residual backup copies up to 90 days. These are three incompatible timelines for the same obligation, creating data-protection and contractual exposure.

- ✓ `data-retention-policy.md:71` — "9.2 Vendors must delete Northwind data within 30 days of termination."
- ✓ `vendor-security-addendum.md:54` — "7.1 Upon termination, Vendor must return or destroy all Northwind data within"
- ✓ `vendor-security-addendum.md:55` — "10 business days and certify destruction in writing."
- ✓ `vendor-security-addendum.md:57` — "7.2 Any residual copies in backups must be destroyed within 90 days."

### Runbook points to Vendor Security Addendum section 9.3, which does not exist

Type: `cross-reference`

During a third-party incident, the runbook directs responders to escalation contacts in section 9.3 of the Vendor Security Addendum. That addendum only has sections 1 through 8, ending with Escalation, so the referenced contacts cannot be found when they are needed.

- ✓ `incident-response-runbook.md:37` — "4.2 If the incident involves a third-party processor, contact the vendor using"
- ✓ `incident-response-runbook.md:38` — "the escalation contacts in the Vendor Security Addendum, section 9.3."
- ✓ `vendor-security-addendum.md:59` — "## 8. Escalation"

## MEDIUM (6)

### Backup retention stated as 35 days and 90 days in the same policy

Type: `contradiction`

Section 4.3 and Appendix A say backups are retained 35 days on a rolling basis, but section 6 says encrypted backups are kept 90 days in cold storage before destruction. The two values in one policy make it impossible to know when backup data is actually destroyed, which matters for legal holds and restore expectations.

- ✓ `data-retention-policy.md:34` — "4.3 **Backups** are retained for 35 days on a rolling basis."
- ✓ `data-retention-policy.md:49` — "Backups are encrypted at rest. Encrypted backups are kept for 90 days in cold"
- ✓ `data-retention-policy.md:84` — "| Backups             | S3 cold storage  | 35 days   |"

### Access-log retention: 30 days in the policy vs 180 days in the addendum

Type: `contradiction`

The Data Retention Policy retains access logs for 30 days, while the Vendor Security Addendum says vendor access logs stored by Northwind are retained for 180 days. If the 30-day pipeline deletion wins, investigation evidence for vendor-related incidents will be gone long before the 180-day expectation.

- ✓ `data-retention-policy.md:31` — "4.2 **Access logs** (authentication, authorization and admin actions) are"
- ✓ `data-retention-policy.md:32` — "retained for 30 days."
- ✓ `vendor-security-addendum.md:43` — "5.2 Vendor access logs stored by Northwind are retained for **180 days**."

### Access review frequency: quarterly vs every six months

Type: `contradiction`

The Data Retention Policy says production access is reviewed quarterly by Security, while the Employee Handbook says managers review team access every six months and the Incident Response Runbook says the SOC reviews privileged access every six months. Different owners and cadences make it unclear whether a quarterly control is actually being met.

- ✓ `data-retention-policy.md:54` — "7.1 Access to production data is reviewed **quarterly** by the Security team."
- ✓ `employee-handbook-excerpt.md:18` — "Managers review their team's access **every six months**. The Security team"
- ✓ `incident-response-runbook.md:56` — "6.2 The SOC reviews privileged access **every six months** as part of the"

### Vendor addendum's escalation pointer leads to the runbook's break-glass section

Type: `cross-reference`

The Vendor Security Addendum tells readers to follow the Incident Response Runbook section 5.2 for escalation during an active incident, but section 5.2 of the runbook is the break-glass MFA procedure, not an escalation procedure. Combined with the runbook's broken pointer back to the addendum, there is no reliable escalation path.

- ✓ `vendor-security-addendum.md:61` — "For escalation during an active incident, follow the Incident Response"
- ✓ `vendor-security-addendum.md:62` — "Runbook, section 5.2."
- ✓ `incident-response-runbook.md:42` — "## 5. Break-glass procedure"

### Handbook references Data Retention Policy v4.1 while the corpus contains v4.2

Type: `stale`

The Employee Handbook says security topics are governed by the Data Retention Policy v4.1, but the policy in the corpus is v4.2, and its document-control section only says it supersedes v4.0. The status of v4.1 is therefore undefined, leaving readers unsure which version applies.

- ✓ `employee-handbook-excerpt.md:37` — "Security topics are governed by the Data Retention Policy (v4.1), the Vendor"
- ✓ `data-retention-policy.md:3` — "Version: 4.2"
- ✓ `data-retention-policy.md:75` — "This version supersedes v4.0. Changes in 4.2: clarified backup retention and"

### Policy defines security artifacts but sets no retention period for them

Type: `missing`

The Data Retention Policy lists security artifacts (alerts, incident tickets, forensic captures and evidence) in its definitions and states that it defines how long security artifacts are kept, but no retention period appears in section 4 or Appendix A. The only concrete figure is the runbook's 180 days for incident artifacts, which is not incorporated into the policy.

- ✓ `data-retention-policy.md:23` — "- **Security artifacts**: alerts, incident tickets, forensic captures and"
- ✓ `data-retention-policy.md:24` — "  related evidence."
- ✓ `incident-response-runbook.md:34` — "4.1 Incident artifacts are preserved for **180 days**, or longer under legal"

## LOW (1)

### Customer Data is defined twice, and a different term is used in the deletion clause

Type: `risk`

Section 2 says Customer Data is defined in the Master Services Agreement, while section 3 also defines it locally. Section 4.4 then uses the undefined term Customer Content for the termination-deletion rule. These terminology differences could lead to different scopes being applied to deletion obligations.

- ✓ `data-retention-policy.md:16` — "Northwind data. Customer Data is defined in the Master Services Agreement."
- ✓ `data-retention-policy.md:20` — "- **Customer Data**: any content uploaded by a customer to a Northwind service."
- ✓ `data-retention-policy.md:36` — "4.4 **Customer Content** is deleted 30 days after contract termination,"
