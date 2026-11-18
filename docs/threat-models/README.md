# Threat models

The planner agent flags tickets that touch authentication, roles, personal data, payments, or
anything reachable without logging in (label `needs-threat-model`), and writes a short STRIDE
model into the ticket. The implementer saves it here as `<ticket>-<slug>.md` along with the
code, and turns each mitigation into a test.

Template:

```markdown
# <ticket> <title>
Assets: ...
Entry points: ...
| STRIDE | Threat | Mitigation | Test |
|---|---|---|---|
| Spoofing | ... | ... | test/... |
| Tampering | ... | ... | ... |
| Repudiation | ... | ... | ... |
| Information disclosure | ... | ... | ... |
| Denial of service | ... | ... | ... |
| Elevation of privilege | ... | ... | ... |
```
