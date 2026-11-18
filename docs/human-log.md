# Human log

Every action a person took on the factory, and which of the three decisions it was.
The authoritative copy is the audit log (`node scripts/audit-query.mjs --humans`): deploy approvals
are recorded there automatically, and `gh workflow run human-log.yml` records the rest. This file
is the readable summary for the M1 page and the demo. Only people edit it.

Decisions: **D1** deploy to production · **D2** spend above the cap · **D3** destructive change to data ·
**setup** one-time harness setup (not a run-time decision) · **kill** kill switch or resume ·
**backlog** product-owner input (a wish or a ticket)

| When (UTC) | Who | What | Decision | Ticket |
|---|---|---|---|---|
| | | Created `main` from the setup branch | setup | |
| | | Created the factory-bot GitHub App and installed it | setup | |
| | | Created the Anthropic workspace, spend limit and key | setup | |
| | | Created the Render service from `render.yaml` | setup | |
| | | Ran `scripts/setup/bootstrap-github.sh` | setup | |
| | | Set secrets (`gh secret set ...`) | setup | |
| | | Opened the M1 first ticket "Public room catalogue" | backlog | |
| | | Approved the production deploy | D1 | |
