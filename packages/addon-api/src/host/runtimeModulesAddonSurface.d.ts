/**
 * Ambient modules, part 2: the host names first-party addons used through `@/` aliases
 * (Kassis plan K0, approved 2026-12-16). Same-name `declare module` blocks merge with
 * runtimeModules.d.ts. Types are loose first; exact props follow per addon.
 */
declare module '@kassis/host-sdk' {
  export { useAuth, getAuthHeaders, getAuthToken } from '@kassis/addon-api/host';
  export type { AuthContextValue, UseAuth, GetAuthHeaders, GetAuthToken } from '@kassis/addon-api/host';
  export { createPageUrl, createCaseUrl, createInvestigationUrl } from '@kassis/addon-api/host';
  export { NavigationControls, LAYOUT } from '@kassis/addon-api/host';
  export type { CreatePageUrl, CreateCaseUrl, CreateInvestigationUrl } from '@kassis/addon-api/host';
  export type { NavigationControlsProps, HostGraphLayout } from '@kassis/addon-api/host';
  export { listManagementApi, settingsService, getI18n } from '@kassis/addon-api/host';
  export { registerHostGraphApi, registerHostRiskCalculation } from '@kassis/addon-api/host';
  export type { SettingsService, HostI18n, GetI18n, HostGraphId } from '@kassis/addon-api/host';
  export type { HostGraphRecord, HostGraphApi, RegisterHostGraphApi } from '@kassis/addon-api/host';
  export type { RegisterHostRiskCalculation } from '@kassis/addon-api/host';
  export { EmployeeMultiSelect, EmployeeSelect, OrgUnitSelect } from '@kassis/addon-api/host';
  export { OrgUnitMultiSelect, JobTitleSelect, CountrySelect } from '@kassis/addon-api/host';
  export { ConfirmDialogPanel, referenceDataClient, getCurrencies } from '@kassis/addon-api/host';
  export { listOrgUnits, useOrgUnitSearch } from '@kassis/addon-api/host';
  export type { ReferenceRecord, EmployeeMultiSelectProps, EmployeeSelectProps } from '@kassis/addon-api/host';
  export type { OrgUnitSelectProps, OrgUnitMultiSelectProps } from '@kassis/addon-api/host';
  export type { JobTitleSelectProps, CountrySelectProps } from '@kassis/addon-api/host';
  export type { ConfirmDialogPanelProps, ReferenceDataClient } from '@kassis/addon-api/host';
  export type { ReferenceQueryResult, UseOrgUnitSearch } from '@kassis/addon-api/host';
  export { SchemaFormRenderer, SchemaDetailRenderer } from '@kassis/addon-api/host';
  export { SchemaStepSummaryTarget, PartyFormRenderer } from '@kassis/addon-api/host';
  export type { SchemaFormData, SchemaFormRendererProps } from '@kassis/addon-api/host';
  export type { SchemaDetailRendererProps, SchemaStepSummaryTargetProps } from '@kassis/addon-api/host';
  export type { PartyFormRendererProps } from '@kassis/addon-api/host';
  export { GroupDetailPanel, PartyGroup, useGroupCreator } from '@kassis/addon-api/host';
  export type { PartyGroupId, GroupDetailPanelProps, PartyGroupApi } from '@kassis/addon-api/host';
  export type { GroupCreator } from '@kassis/addon-api/host';
  export { validateTemplateData, ComplianceScore } from '@kassis/addon-api/host';
  export type { TemplateValidationResult, ComplianceScoreApi } from '@kassis/addon-api/host';
  export { QuestionsRunner } from '@kassis/addon-api/host';
  export type { QuestionsRunnerProps } from '@kassis/addon-api/host';
  export { hostEvents } from '@kassis/addon-api/host';
  export type { DocumentFieldHighlightDetail, HighlightRecordRef } from '@kassis/addon-api/host';
  export type { SearchHighlightDetail, RiskSnapshotEventDetail } from '@kassis/addon-api/host';
  export type { DateFormatChangedDetail, HostEventMap, HostEventName } from '@kassis/addon-api/host';
  export type { HostEventHandler, HostEventBus } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/i18n' {
  export { getI18n } from '@kassis/addon-api/host';
  export type { HostI18n, GetI18n } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/entities' {
  export { GroupDetailPanel, PartyGroup, useGroupCreator } from '@kassis/addon-api/host';
  export type { PartyGroupId, GroupDetailPanelProps, PartyGroupApi } from '@kassis/addon-api/host';
  export type { GroupCreator } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/caseWorkspace' {
  export { InvestigationWizard, investigationWizardAPI } from '@kassis/addon-api/host';
  export { InvestigationFloatingWidget, getSafeNotesPanelLayout } from '@kassis/addon-api/host';
  export { toTitleCase, useInvestigationNotifications } from '@kassis/addon-api/host';
  export { UploadFile, runAiOperation, CaseAnnotations } from '@kassis/addon-api/host';
  export { createCaseFromInvestigation, handleCaseCreationError } from '@kassis/addon-api/host';
  export { resolveInheritedJurisdictionCode, sanitizeRiskScoreInput } from '@kassis/addon-api/host';
  export type { InvestigationWizardData, InvestigationWizardProps } from '@kassis/addon-api/host';
  export type { InvestigationWizardApi, InvestigationFloatingWidgetProps } from '@kassis/addon-api/host';
  export type { PanelPosition, PanelSize, InvestigationNotifications } from '@kassis/addon-api/host';
  export type { CaseAnnotationsApi } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/studio' {
  export { HostContextProvider, PageCardShell } from '@kassis/addon-api/host';
  export { buildPageCardShellState, buildPageCardShellActions } from '@kassis/addon-api/host';
  export { createPageWidget, registerWidgetComponents } from '@kassis/addon-api/host';
  export { usePageCardRegistration, usePageRuntime, usePageWidgetSelection } from '@kassis/addon-api/host';
  export { getListCollectionSource, getPartyCollectionSource } from '@kassis/addon-api/host';
  export { registerListCollectionSource, useHostListCollection } from '@kassis/addon-api/host';
  export { useHostPartyList, registerStudioPageWidget } from '@kassis/addon-api/host';
  export { useCrossWidgetFilter, useListCollectionFilter } from '@kassis/addon-api/host';
  export { usePartyCollectionFilter } from '@kassis/addon-api/host';
  export type { HostContext, HostContextNamespaceValues, HostContextProviderProps } from '@kassis/addon-api/host';
  export type { PageCardShellMetric, PageCardShellState, PageCardShellActions } from '@kassis/addon-api/host';
  export type { PageCardShellProps, BuildPageCardShellState } from '@kassis/addon-api/host';
  export type { BuildPageCardShellActions, PageWidgetDefinition } from '@kassis/addon-api/host';
  export type { CreatePageWidget, RegisterWidgetComponents, PageRefreshHandler } from '@kassis/addon-api/host';
  export type { PageMetricsProvider, UsePageCardRegistrationOptions } from '@kassis/addon-api/host';
  export type { UsePageCardRegistration, PageRuntimeContextValue } from '@kassis/addon-api/host';
  export type { UsePageRuntime, PageWidgetSelectionContextValue } from '@kassis/addon-api/host';
  export type { UsePageWidgetSelection, ListCollectionSource } from '@kassis/addon-api/host';
  export type { RegisterListCollectionSource, HostListCollection } from '@kassis/addon-api/host';
  export type { HostPartyList, HostStudioPageWidget, RegisterStudioPageWidget } from '@kassis/addon-api/host';
  export type { CrossWidgetFilter, CollectionFilter, ListCollectionFilter } from '@kassis/addon-api/host';
  export type { PartyCollectionFilter } from '@kassis/addon-api/host';
  export type { PartyCollectionSource } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/documents' {
  export { DocumentManager, DocumentTagPicker, PreviewModal } from '@kassis/addon-api/host';
  export { useDocumentSearch, analyzeDocument, askDocumentQuestion } from '@kassis/addon-api/host';
  export { listEntries, createEntry, deleteEntry, chatQuery } from '@kassis/addon-api/host';
  export { listKbDocuments, uploadKbDocument, deleteKbDocument } from '@kassis/addon-api/host';
  export type { DocumentJsonValue, DocumentSearchRecord, PreviewDocument } from '@kassis/addon-api/host';
  export type { DocumentOwnerContext, DocumentManagerProps } from '@kassis/addon-api/host';
  export type { DocumentTagPickerProps, PreviewModalProps } from '@kassis/addon-api/host';
  export type { DocumentSearchParams, UseDocumentSearchResult } from '@kassis/addon-api/host';
  export type { UseDocumentSearch, DocumentId, KnowledgeBaseListResult } from '@kassis/addon-api/host';
}
