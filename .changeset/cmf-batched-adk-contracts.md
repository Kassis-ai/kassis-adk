---
'@kassis/addon-api': minor
'@kassis/addon-sdk': minor
---

Add batched additive host API 1 contracts (CMF-08, CMF-07, CMF-17).

- **CMF-08 (`@kassis/addon-sdk`)**: Add pure TypeScript fail-closed approval guard helpers (`APPROVAL_UNAVAILABLE_KEY`, `APPROVAL_UNAVAILABLE_MESSAGE`, `createApprovalHoldNotice`, `isApprovalHoldResult`, `createApprovalGuardClient`, and supporting types including `ApprovalGuardClientInput`, `ApprovalGuardClientOptions`, `ApprovalGuardClient`, `ApprovalGuardEngineLike`, `ApprovalGuardActor`, `ApprovalHoldResult`, and `ApprovalHoldNotice`). The existing facade-level `ApprovalGuardInput` in `coreFacades.ts` is unchanged.
- **CMF-07 (`@kassis/addon-sdk`)**: Add additive typed Prisma-style delegate and runtime host context types (`AddonModelDelegate`, `AddonTypedDataClient`, `AddonCapabilityConsumer`, and `AddonRuntimeHostContext`) without altering `AddonTier1DataClient` or `AddonContext`.
- **CMF-17 (`@kassis/addon-api`)**: Add typed host↔addon DOM event bridge contract (`events.ts`, re-exported from `@kassis/addon-api/host` and declared on `@kassis/host-sdk`): `hostEvents`, `HostEventBus`, `HostEventMap`, `HostEventName`, `HostEventHandler`, `DocumentFieldHighlightDetail`, `HighlightRecordRef`, `SearchHighlightDetail`, `RiskSnapshotEventDetail` (extending the existing `RiskSnapshotCurrentDetail`), and `DateFormatChangedDetail`.
