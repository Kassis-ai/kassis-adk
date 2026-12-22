export type { JsonArray, JsonObject, JsonPrimitive, JsonSchema, JsonValue } from './json.js';
export type { Disposable } from './disposable.js';

export type {
  AddonIdentity,
  AddonLogger,
  AddonPrincipal,
  AddonTier,
  TenantScope,
} from './context/addonIdentity.js';
export {
  AddonContractError,
  assertAddonCaller,
  assertUserCaller,
  type AddonCaller,
} from './context/addonCaller.js';
export {
  callerOnlyCapability,
  type CallerOnlyCapability,
  type CapabilityConsumer,
  type CapabilityForCaller,
} from './context/capabilityCaller.js';
export type {
  AddonDeclarations,
  AddonTypeMap,
  CapabilityContracts,
  DeclareAddon,
  EventPayloads,
  ManifestAuditActions,
  ManifestConsumedCapabilities,
  ManifestJobTypes,
  ManifestPermissionNames,
  ManifestPromptKeys,
  ManifestPublishedEvents,
  ManifestSecretKeys,
  ManifestSubscribedEvents,
} from './context/addonDeclarations.js';
export type {
  AddonDataBatchResult,
  AddonDataBatchStatement,
  AddonDataClient,
  AddonDataExecuteResult,
  AddonDataQueryResult,
  AddonDataReadOptions,
  AddonDataReadResult,
  AddonSqlParam,
  AddonTier1DataClient,
  AddonTier2DataClient,
  SqlValue,
} from './context/dataClient.js';
export type {
  AddonEvent,
  AddonFetchInit,
  AddonFetchResponse,
  AddonJob,
  AddonPromptPack,
  AddonRouter,
  AuditDetail,
  AuditEntry,
  AuditFacade,
  AuditPage,
  AuditSearchQuery,
  AuditSubjectRef,
  CapabilitiesFacade,
  CapabilityProvision,
  EnsureFlagInput,
  EventHandler,
  EventSubscriptionOptions,
  EventsFacade,
  FlagChange,
  FlagRuleEvent,
  FlagTarget,
  FlagsFacade,
  HttpFacade,
  HttpMethod,
  JobEnqueueOptions,
  JobHandler,
  JobRef,
  JobRegistrationOptions,
  JobState,
  JobStatus,
  JobsFacade,
  LlmFacade,
  LlmInvokeOptions,
  LlmResult,
  LlmUsage,
  LockHandle,
  LocksFacade,
  NotificationInput,
  NotificationPriority,
  NotificationTypeOptions,
  NotificationsFacade,
  OwnerFlag,
  PromptVariables,
  PromptsFacade,
  RouteMountOptions,
  RoutesFacade,
  SearchSettings,
  SecretsFacade,
  SettingsFacade,
} from './context/platformFacades.js';
export type {
  PolicyEvaluationInput,
  ProfileFactorsInput,
  RiskAssessmentInput,
  RiskAssessmentStatus,
  RiskAssessmentSubmission,
  RiskFacade,
  RiskLane,
  RiskSnapshot,
  RiskSubject,
  RiskSubmitResult,
  ScreeningFactorsInput,
} from './context/riskFacade.js';
export type {
  ApprovalActor,
  ApprovalApplier,
  ApprovalApplierContext,
  ApprovalGuardInput,
  ApprovalGuardResult,
  ApprovalOutcome,
  ApprovalsFacade,
  CaseCreateInput,
  CaseEntityLink,
  CaseRecord,
  CasesFacade,
  CommunicationAccessCheck,
  CommunicationFacade,
  CommunicationListQuery,
  CommunicationMessage,
  CommunicationSendInput,
  CommunicationSendResult,
  CoreFacades,
  DocumentCreateInput,
  DocumentIndexInput,
  DocumentRecord,
  DocumentTagMatch,
  DocumentTextSource,
  DocumentsFacade,
  DuplicateCandidate,
  DuplicateMatch,
  EntitiesFacade,
  EntityLinkInput,
  EntityLinkResult,
  EntitySearchHit,
  EntitySearchQuery,
  PartiesFacade,
  PreferenceWriteResult,
  UserSummary,
  UsersFacade,
} from './context/coreFacades.js';
export type { AddonContext, AddonModule } from './context/addonContext.js';
export type {
  PrincipalFacade,
  RouteGuards,
  RouteMiddleware,
  RouteServeOptions,
} from './context/tier1PlatformMembers.js';
export type {
  CommunicationDirectInput,
  CommunicationDirectResult,
  GraphAssessmentDirect,
  JurisdictionDirect,
  LinkedEntityMax,
  PartyScreeningDirect,
  RiskBridgeSnapshot,
  RiskBridgeSubmitResult,
  RiskPlatformSubmit,
  SchemaProfileDirect,
  UboEntityDirect,
} from './context/tier1DirectTypes.js';
export type {
  FileTextExtraction,
  HostJobRef,
  JobSchedulerQueue,
  JobSchedulerRow,
  JobSchedulerTemplate,
  JobsHost,
  LlmDirectRequest,
  LlmDirectResult,
  PromptDirectResult,
  PromptResolveOptions,
  RateLimitFacade,
  RateLimitResult,
  SqlNamespace,
  SqlQuery,
  WidgetSchemaFacade,
  WidgetSchemaInput,
} from './context/tier1HostTypes.js';

export {
  defineAddon,
  defineRecordType,
  type AddonManifestContract,
  type DefinedAddon,
  type DefineAddonInput,
  type RecordTypeAuditSubject,
  type RecordTypeDefinition,
} from './define/defineAddon.js';

export type { AddonExtensionPoints } from './extend/addonExtensionPoints.js';
export type * from './extend/extensionContributions.js';
export {
  ownerAccessAllows,
  ownerAccessFinding,
  type OwnerAccessRegistration,
} from './extend/ownerContributions.js';
export { viewerScopedAnalytics } from './extend/analyticsContract.js';
export type * from './extend/searchContract.js';
export type * from './extend/changeContract.js';
export {
  CHANGE_KINDS,
  changePreviewMismatches,
  defineChangeOperation,
  previewContentToConfirm,
} from './extend/changeContract.js';
export * from './extend/changeBatch.js';
export {
  HOST_FEATURE_IDS,
  HOST_FEATURE_METHODS,
  hostFeaturesOf,
  unknownHostFeaturesOf,
  type HostFeatureId,
} from './extend/hostFeatures.js';

export type * from './manifest/manifestV2Types.js';
export {
  MANIFEST_EXTEND_POINT_IDS,
  MANIFEST_RESOURCE_SENSITIVITY_LEVELS,
  MANIFEST_SEALED_SENSITIVITY_LEVELS,
  MANIFEST_SEARCH_INDEX_MODES,
  type ManifestExtendPointId,
  type ManifestResourceSensitivity,
  type ManifestSearchIndexMode,
} from './manifest/manifestV2Catalog.js';
export {
  manifestAccessFindings,
  manifestRecordViewPolicy,
  type ManifestRecordViewPolicy,
} from './manifest/manifestV2Access.js';
export {
  manifestChangePolicy,
  manifestRecordTextPolicy,
  type ManifestChangePolicy,
  type ManifestRecordTextPolicy,
} from './manifest/manifestV2Contributions.js';
export type * from './manifest/manifestV2RecordCopies.js';
export { manifestRecordCopies, recordCopyGaps } from './manifest/manifestV2RecordCopies.js';
export { ADDON_MANIFEST_V2_SCHEMA } from './manifest/manifestV2Schema.js';
export {
  addonDataSchemaName,
  addonGroupNamespacePrefixes,
  addonNamespacePrefixes,
  type ManifestValidationOptions,
} from './manifest/manifestV2Rules.js';
export {
  manifestHostServices,
  manifestTableAccess,
  type AddonIsolationMode,
  type ManifestTableAccess,
} from './manifest/manifestV2Isolation.js';
export {
  MANIFEST_V1_FIELD_HOMES,
  validateManifestV2,
  type ManifestValidationResult,
} from './manifest/validateManifestV2.js';

export {
  KADK_CATEGORY_HUNDREDS,
  createKadkIssue,
  fillKadkTemplate,
  getKadkCode,
  listKadkCodes,
  type KadkCategory,
  type KadkCode,
  type KadkCodeDefinition,
  type KadkIssue,
  type KadkSeverity,
  type KadkTemplateValues,
} from './codes/kadkCodes.js';

export {
  GUARDRAIL_GROUP_LABELS,
  GUARDRAIL_LEVEL_LABELS,
  formatGuardrailCheck,
  getGuardrailCatalogEntry,
  listGuardrailCatalogEntries,
  requireGuardrailCatalogEntry,
  type GuardrailCatalogEntry,
  type GuardrailGroup,
  type GuardrailLevel,
} from './guardrails/guardrailCatalog.js';
