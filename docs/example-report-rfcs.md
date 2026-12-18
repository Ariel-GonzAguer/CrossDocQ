# CrossDoc report

Model: `subq-savant-1.4`
Documents: 18 (47,748 lines)
Findings: 5
Tokens: 626,102 in / 6,414 out
Reasoning (final attempt): 27,510 chars
Elapsed: 189.5s
Attempts: 2
Citations verified: 11/11

## Summary

The corpus is a collection of HTTP-related RFCs spanning multiple generations, from RFC 6265/6266/6750 through RFC 7230-7235 to the 2022 replacements RFC 9110-9114, plus extensions such as RFC 8246, RFC 8942, RFC 9204, and RFC 9218. It is internally consistent within each generation, but because older and newer specifications are both present, several normative definitions conflict. The most consequential conflicts concern validator comparison, If-Range parsing, OWS grammar, Warning generation, and Via grammar.

## MEDIUM (4)

### Last-Modified strong-validator threshold: 60 seconds vs. 1 second

Type: `contradiction`

RFC 7232 treats a Last-Modified value as strong only when it is at least 60 seconds before the Date value, whereas RFC 9110 accepts a Date value at least one second after Last-Modified (plus reason to trust the clocks). A cache validating the same response can therefore reach different conclusions about whether the validator is strong.

- ✓ `rfc7232.txt:431` — "The presented Last-Modified time is at least 60 seconds before the"
- ✓ `rfc9110.txt:3548` — "That cache entry includes a Date value which is at least one second"

### If-Range validator discrimination: first two vs. first three characters

Type: `contradiction`

RFC 7233 tells recipients to examine the first two characters for a DQUOTE when distinguishing an entity-tag from an HTTP-date, while RFC 9110 examines the first three. The difference matters for weak tags beginning with W/, which the two-character test can misclassify.

- ✓ `rfc7233.txt:513` — "distinguished from a valid HTTP-date by examining the first two"
- ✓ `rfc9110.txt:6134` — "examining the first three characters for a DQUOTE."

### Warning 214 required by RFC 7230 but obsoleted by RFC 9111

Type: `contradiction`

RFC 7230 requires a transforming proxy to add a Warning header with warn-code 214, but RFC 9111 obsoletes the Warning field entirely. Implementers are left with a mandatory generation rule for a field that no longer has defined semantics in the current caching specification.

- ✓ `rfc7230.txt:2765` — "payload MUST add a Warning header field with the warn-code of 214"
- ✓ `rfc9111.txt:1531` — "reflected in the status code.  This specification obsoletes it, as it"

### Incompatible OWS definitions: obs-fold allowed vs. SP/HTAB only

Type: `contradiction`

RFC 6265 defines OWS as allowing obsolete line folding (obs-fold = CRLF), while RFC 7230 defines OWS as only SP or HTAB and deprecates obs-fold. A shared parser cannot satisfy both grammars for the same rule name.

- ✓ `rfc6265.txt:258` — "OWS            = *( [ obs-fold ] WSP )"
- ✓ `rfc6265.txt:260` — "obs-fold       = CRLF"
- ✓ `rfc7230.txt:1351` — "OWS            = *( SP / HTAB )"

## LOW (1)

### Via received-by grammar superseded between RFC 7230 and RFC 9110

Type: `stale`

RFC 7230 defines Via's received-by as either uri-host with an optional port or a pseudonym, while RFC 9110 redefines it as a pseudonym with an optional port. The newer document explicitly removes uri-host, so the older normative grammar is stale for implementations following current HTTP semantics.

- ✓ `rfc7230.txt:2624` — "received-by       = ( uri-host [ ":" port ] ) / pseudonym"
- ✓ `rfc9110.txt:2678` — "received-by       = pseudonym [ ":" port ]"
