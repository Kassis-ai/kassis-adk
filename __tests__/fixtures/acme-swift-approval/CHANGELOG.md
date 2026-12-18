# Changelog

## Unreleased

- Require the declared ingest permission on message submission. This tier 2 code change distinguishes the write from the shared view gate. It grants no additional access.
- `GET /release-policy` returns the registered subject type. The registered applier and the outcome hooks use `ctx.principal` from the engine.

## 0.1.0

- BRD-ADK-001 Mode A. Own schema `addon_acme_swift_approval`, tables `swift_messages` and `swift_message_history`.
- Ingest, queue, detail, release-policy probe, approval applier, expiry job, and the approvals page.
- Gaps recorded for frozen configuration (FR-57), runner health (FR-60), the tier 2 route body (NFR-03), approver notification (FR-35), the two-approver policy (FR-25), MCP (FR-61) and the timing target (NFR-04).
