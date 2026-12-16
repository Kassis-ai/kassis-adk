/**
 * Ambient modules, part 2: the host names first-party addons used through `@/` aliases
 * (Kassis plan K0, approved 2026-12-16). Same-name `declare module` blocks merge with
 * runtimeModules.d.ts. Types are loose first; exact props follow per addon.
 */
declare module '@kassis/host-sdk' {
  export { useAuth, getAuthHeaders, getAuthToken } from './auth.js';
  export type { AuthContextValue, UseAuth, GetAuthHeaders, GetAuthToken } from './auth.js';
  export { createPageUrl, createCaseUrl, createInvestigationUrl } from './navigation.js';
  export { NavigationControls, LAYOUT } from './navigation.js';
  export type { CreatePageUrl, CreateCaseUrl, CreateInvestigationUrl } from './navigation.js';
  export type { NavigationControlsProps, HostGraphLayout } from './navigation.js';
  export { listManagementApi, settingsService, getI18n } from './platform.js';
  export { registerHostGraphApi, registerHostRiskCalculation } from './platform.js';
  export type { SettingsService, HostI18n, GetI18n, HostGraphId } from './platform.js';
  export type { HostGraphRecord, HostGraphApi, RegisterHostGraphApi } from './platform.js';
  export type { RegisterHostRiskCalculation } from './platform.js';
  export { EmployeeMultiSelect, EmployeeSelect, OrgUnitSelect } from './pickers.js';
  export { OrgUnitMultiSelect, JobTitleSelect, CountrySelect } from './pickers.js';
  export { ConfirmDialogPanel, referenceDataClient, getCurrencies } from './pickers.js';
  export { listOrgUnits, useOrgUnitSearch } from './pickers.js';
  export type { ReferenceRecord, EmployeeMultiSelectProps, EmployeeSelectProps } from './pickers.js';
  export type { OrgUnitSelectProps, OrgUnitMultiSelectProps } from './pickers.js';
  export type { JobTitleSelectProps, CountrySelectProps } from './pickers.js';
  export type { ConfirmDialogPanelProps, ReferenceDataClient } from './pickers.js';
  export type { ReferenceQueryResult, UseOrgUnitSearch } from './pickers.js';
  export { SchemaFormRenderer, SchemaDetailRenderer } from './schemaForms.js';
  export { SchemaStepSummaryTarget, PartyFormRenderer } from './schemaForms.js';
  export type { SchemaFormData, SchemaFormRendererProps } from './schemaForms.js';
  export type { SchemaDetailRendererProps, SchemaStepSummaryTargetProps } from './schemaForms.js';
  export type { PartyFormRendererProps } from './schemaForms.js';
  export { GroupDetailPanel, PartyGroup, useGroupCreator } from './groups.js';
  export type { PartyGroupId, GroupDetailPanelProps, PartyGroupApi } from './groups.js';
  export type { GroupCreator } from './groups.js';
  export { validateTemplateData, ComplianceScore } from './workflow.js';
  export type { TemplateValidationResult, ComplianceScoreApi } from './workflow.js';
  export { QuestionsRunner } from './questionnaires.js';
  export type { QuestionsRunnerProps } from './questionnaires.js';
}

declare module '@kassis/host-sdk/i18n' {
  export { getI18n } from './platform.js';
  export type { HostI18n, GetI18n } from './platform.js';
}

declare module '@kassis/host-sdk/entities' {
  export { GroupDetailPanel, PartyGroup, useGroupCreator } from './groups.js';
  export type { PartyGroupId, GroupDetailPanelProps, PartyGroupApi } from './groups.js';
  export type { GroupCreator } from './groups.js';
}

declare module '@kassis/host-sdk/caseWorkspace' {
  export { InvestigationWizard, investigationWizardAPI } from './investigations.js';
  export { InvestigationFloatingWidget, getSafeNotesPanelLayout } from './investigations.js';
  export { toTitleCase, useInvestigationNotifications } from './investigations.js';
  export { UploadFile, runAiOperation, CaseAnnotations } from './investigations.js';
  export { createCaseFromInvestigation, handleCaseCreationError } from './investigations.js';
  export { resolveInheritedJurisdictionCode, sanitizeRiskScoreInput } from './investigations.js';
  export type { InvestigationWizardData, InvestigationWizardProps } from './investigations.js';
  export type { InvestigationWizardApi, InvestigationFloatingWidgetProps } from './investigations.js';
  export type { PanelPosition, PanelSize, InvestigationNotifications } from './investigations.js';
  export type { CaseAnnotationsApi } from './investigations.js';
}

declare module '@kassis/host-sdk/studio' {
  export { HostContextProvider, PageCardShell } from './studio.js';
  export { buildPageCardShellState, buildPageCardShellActions } from './studio.js';
  export { createPageWidget, registerWidgetComponents } from './studio.js';
  export { usePageCardRegistration, usePageRuntime, usePageWidgetSelection } from './studio.js';
  export { getListCollectionSource, getPartyCollectionSource } from './studio.js';
  export { registerListCollectionSource, useHostListCollection } from './studio.js';
  export { useHostPartyList, registerStudioPageWidget } from './studio.js';
  export { useCrossWidgetFilter, useListCollectionFilter } from './studio.js';
  export { usePartyCollectionFilter } from './studio.js';
  export type { HostContext, HostContextNamespaceValues, HostContextProviderProps } from './studio.js';
  export type { PageCardShellMetric, PageCardShellState, PageCardShellActions } from './studio.js';
  export type { PageCardShellProps, BuildPageCardShellState } from './studio.js';
  export type { BuildPageCardShellActions, PageWidgetDefinition } from './studio.js';
  export type { CreatePageWidget, RegisterWidgetComponents, PageRefreshHandler } from './studio.js';
  export type { PageMetricsProvider, UsePageCardRegistrationOptions } from './studio.js';
  export type { UsePageCardRegistration, PageRuntimeContextValue } from './studio.js';
  export type { UsePageRuntime, PageWidgetSelectionContextValue } from './studio.js';
  export type { UsePageWidgetSelection, ListCollectionSource } from './studio.js';
  export type { RegisterListCollectionSource, HostListCollection } from './studio.js';
  export type { HostPartyList, HostStudioPageWidget, RegisterStudioPageWidget } from './studio.js';
  export type { CrossWidgetFilter, CollectionFilter, ListCollectionFilter } from './studio.js';
  export type { PartyCollectionFilter } from './studio.js';
  export type { PartyCollectionSource } from './slots.js';
}

declare module '@kassis/host-sdk/documents' {
  export { DocumentManager, DocumentTagPicker, PreviewModal } from './documentWorkspace.js';
  export { useDocumentSearch, analyzeDocument, askDocumentQuestion } from './documentWorkspace.js';
  export { listEntries, createEntry, deleteEntry, chatQuery } from './documentWorkspace.js';
  export { listKbDocuments, uploadKbDocument, deleteKbDocument } from './documentWorkspace.js';
  export type { DocumentJsonValue, DocumentSearchRecord, PreviewDocument } from './documentWorkspace.js';
  export type { DocumentOwnerContext, DocumentManagerProps } from './documentWorkspace.js';
  export type { DocumentTagPickerProps, PreviewModalProps } from './documentWorkspace.js';
  export type { DocumentSearchParams, UseDocumentSearchResult } from './documentWorkspace.js';
  export type { UseDocumentSearch, DocumentId, KnowledgeBaseListResult } from './documentWorkspace.js';
}
