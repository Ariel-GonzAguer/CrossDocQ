# CrossDoc report

Model: `subq-savant-1.4`
Documents: 18 (47,748 lines)
Findings: 2

## Summary

The corpus is a set of 18 IETF documents about HTTP and related protocols: cookies, Content-Disposition, OAuth bearer tokens, HTTP/1.1, caching, HTTP/2, HTTP/3, QPACK, priority, Client Hints, and HTTP Semantics. Much of the set is deliberately layered: older RFCs are kept alongside the RFCs that obsolete them, so many differences are intentional supersession rather than errors. The most serious conflict is between the two current June 2022 documents RFC 9110 and RFC 9112 over CONNECT's default port. Several other normative clashes (PUT with Content-Range, cache request directives, invalidation, duplicate directives, Last-Modified strength) require a reader to know which document supersedes which.

## HIGH (1)

### CONNECT request-target: default port vs no default port

Type: `contradiction`

RFC 9112 tells a client to use the scheme's default port when CONNECT's target URI elides the port, while RFC 9110 says there is no default port and the client MUST send a port even when the URI authority elides it. Both are current (June 2022), so a client and server can disagree about the request-target (for example CONNECT example.com:443 vs CONNECT example.com), breaking tunnel routing and authority checks.

- ✓ `rfc9112.txt:531` — "the scheme's default port if the target URI elides the port."
- ✓ `rfc9110.txt:4271` — "There is no default port; a"
- ✓ `rfc9110.txt:4272` — "client MUST send the port number even if the CONNECT request is based"

## MEDIUM (1)

### PUT with Content-Range: mandatory 400 vs supported partial PUT

Type: `contradiction`

RFC 7231 requires an origin server that allows PUT to answer a PUT containing Content-Range with 400 (Bad Request). RFC 9110 instead describes Content-Range as a request modifier for partial PUT and defines its handling in Section 14.5. A server cannot satisfy both: a client's partial PUT must be rejected under RFC 7231 but may be accepted under RFC 9110.

- ✓ `rfc7231.txt:1582` — "a 400 (Bad Request) response to a PUT request that contains a"
- ✓ `rfc9110.txt:4188` — "Some origin servers support use of the Content-Range header field"
