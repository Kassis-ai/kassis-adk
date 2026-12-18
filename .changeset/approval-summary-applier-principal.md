---
'@kassis/addon-sdk': minor
'@kassis/addon-testkit': minor
---

Add optional `describe` and `ApprovalSummary` on `ApprovableDefinition`, and pass the approver as `ctx.principal` on the applier context. Remove `ctx.core.approvals.isEnforced`. Registration and the applier context do not include `holdIfCutOver`, `gateLegacyApproval`, `approvals.cutover`, or `fromEngine`.
