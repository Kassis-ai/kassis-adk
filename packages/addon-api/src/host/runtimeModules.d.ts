/**
 * Ambient modules for the import names addon source already uses.
 * Included from the host entry. browser-externals.json stays the URL map.
 * Named re-exports: a star export inside declare module does not surface these types.
 */
declare module '@kassis/host-sdk' {
  export { HOST_SDK_VERSION } from './version.js';
  export type { HostSdkVersion } from './version.js';
  export { extensionRegistry, addonWidgetRegistry } from './registries.js';
  export type { ExtensionRegistration, ExtensionRegistry, StudioMode } from './registries.js';
  export type { WidgetStatus, AddonWidgetDefinition, AddonWidgetCategory } from './registries.js';
  export type { AddonWidgetLayoutHints, AddonWidgetLayoutHintKey } from './widgetLayout.js';
  export type { WidgetPlacementHint, ProcessDomain } from './widgetLayout.js';
  export type { AddonWidgetInstance, AddonWidgetRenderProps } from './widgetProps.js';
  export type { AddonWidgetPropertiesProps } from './widgetProps.js';
  export type { AddonWidgetRegistry } from './registries.js';
  export { HOST_SLOTS, settingsTabSlot, getAddonApiBase, getApiErrorMessage } from './slots.js';
  export { registerHostContextNamespace, registerHostListApi } from './slots.js';
  export { registerPartyCollectionSource } from './slots.js';
  export type { HostSlots, SettingsTabSlot, GetAddonApiBase, GetApiErrorMessage } from './slots.js';
  export type { HostCaseInfoSectionProps, HostContextAttributeOption } from './slots.js';
  export type { HostContextNamespaceRegistration, RegisterHostContextNamespace } from './slots.js';
  export type { HostListQueryFilters, HostListApiId, HostListApiPayload } from './slots.js';
  export type { HostListApi, RegisterHostListApi, PartyListQuery } from './slots.js';
  export type { PartyCollectionSource, RegisterPartyCollectionSource } from './slots.js';
  export { BulkActionBar, CardSelect, getWorkspaceAppRegistration } from './workspace.js';
  export { registerWorkspaceApp, PinButton, ShadowMark } from './workspace.js';
  export type { BulkActionBarProps, CardSelectOption, CardSelectProps } from './workspace.js';
  export type { WorkspaceDensity, WorkspaceCardProps } from './workspace.js';
  export type { WorkspaceAppRegistration, GetWorkspaceAppRegistration } from './workspace.js';
  export type { RegisterWorkspaceApp, PinButtonProps, ShadowMarkProps } from './workspace.js';
  export { apiClient, apiRequest, get, post, put, patch, del, postFormData } from './httpClient.js';
  export { HttpError, isForbiddenHttpError, client, extractDataArray } from './httpClient.js';
  export { extractDataObject, unwrapEnvelopeData, extractEnvelopeData } from './httpClient.js';
  export { getApiBase, getApiUrl, lazyImportWithRetry } from './httpClient.js';
  export type { ApiResult, ApiEnvelope, ApiSuccessEnvelope } from './httpClient.js';
  export type { JsonRequestBody, QueryParamValue, QueryParams } from './httpClient.js';
  export type { RequestOptions, EntityClientConfig, EntityApiClient } from './httpClient.js';
  export type { ApiRequest, HttpGet, HttpPost, HttpPut, HttpPatch, HttpDel } from './httpClient.js';
  export type { PostFormData, IsForbiddenHttpError, HttpClient } from './httpClient.js';
  export type { ExtractDataArray, JsonObject, ExtractDataObject } from './httpClient.js';
  export type { UnwrapEnvelopeData, ExtractEnvelopeData, GetApiBase } from './httpClient.js';
  export type { GetApiUrl, LazyImportWithRetry } from './httpClient.js';
  export { registerAddonLocales, useAddonTranslation, useLocale } from './locales.js';
  export type { TranslationTree, AddonLocaleLoaders, AddonTranslationApi } from './locales.js';
  export type { RegisterAddonLocales, UseAddonTranslation, UseLocale } from './locales.js';
  export { ApprovalStatusPanel, useApprovalInbox } from './approvals.js';
  export { useApprovalStatusForSubject } from './approvals.js';
  export type { ApprovalStatusPanelProps, ApprovalInboxItem, ApprovalInbox } from './approvals.js';
  export type { UseApprovalInbox, ApprovalStatusForSubject } from './approvals.js';
  export type { UseApprovalStatusForSubject } from './approvals.js';
  export { riskApi, dispatchRiskSnapshotCurrent, useRiskSnapshot } from './risk.js';
  export { useRiskLandscape, useRiskPlatformFlags, isRiskPlatformGraphEnabled } from './risk.js';
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from './risk.js';
  export { EntityRiskGauge, GraphRiskBadge } from './risk.js';
  export type { RiskLevel, FactorBreakdownItem, RiskSnapshotDetail } from './risk.js';
  export type { RiskFactorBreakdownResponse, RiskSnapshotQuery } from './risk.js';
  export type { LinkedRiskLandscapeEntry, LinkedRiskLandscapeResponse, RiskApi } from './risk.js';
  export type { RiskSnapshotCurrentDetail, DispatchRiskSnapshotCurrent } from './risk.js';
  export type { UseRiskSnapshotResult, UseRiskSnapshot, RiskLandscapeQuery } from './risk.js';
  export type { UseRiskLandscapeResult, UseRiskLandscape, RiskPlatformFlags } from './risk.js';
  export type { UseRiskPlatformFlags, IsRiskPlatformGraphEnabled } from './risk.js';
  export type { ScoreToPlatformLevel, PlatformLevelBadgeClass } from './risk.js';
  export type { ResolveAmlDisplayScore, EntityRiskGaugeProps } from './risk.js';
  export type { GraphRiskBadgeProps } from './risk.js';
  export { buildEchoTrackingResourceId, changesSinceStartEcho, startTrackingEcho } from './echo.js';
  export { registerEchoDiffRenderer, useEchoDiff } from './echo.js';
  export type { BuildEchoTrackingResourceId, EchoDiffComparisonStatus } from './echo.js';
  export type { EchoStartComparison, ChangesSinceStartEcho, StartTrackingEcho } from './echo.js';
  export type { EchoDiffPreview, EchoDiffTemplate, EchoDiffRendererProps } from './echo.js';
  export type { EchoDiffRenderer, RegisterEchoDiffRenderer } from './echo.js';
  export type { OpenEchoChangesSinceStartParams, UseEchoDiffResult } from './echo.js';
  export type { UseEchoDiffOptions, UseEchoDiff } from './echo.js';
  export { Case, CaseAuditTab, CaseChatWidget, CaseCommunicationTab } from './caseWorkspace.js';
  export { CaseDocumentsTab, CaseInfoFieldRow, CaseNotesTab } from './caseWorkspace.js';
  export { useOwnerEmails, useEmailSyncOnMount } from './caseWorkspace.js';
  export { registerCommunicationDiscussionAdapter } from './caseWorkspace.js';
  export type { CaseJsonValue, CaseInvestigationLinkRef } from './caseWorkspace.js';
  export type { CaseWorkflowStepHistoryEntry, CaseActionRecord, CaseApi } from './caseWorkspace.js';
  export type { CaseAuditTabProps, CaseChatWidgetProps } from './caseWorkspace.js';
  export type { CaseCommunicationTabProps, CaseDocumentsTabProps } from './caseWorkspace.js';
  export type { CaseInfoFieldRowProps, CaseNotesTabProps } from './caseWorkspace.js';
  export type { EmailOwnerType, EmailQueryOptions, UseOwnerEmailsResult } from './caseWorkspace.js';
  export type { UseOwnerEmails, UseEmailSyncOnMount } from './caseWorkspace.js';
  export type { DiscussionApiClient } from './caseWorkspace.js';
  export type { RegisterCommunicationDiscussionAdapter } from './caseWorkspace.js';
  export { useCaseViewActions, useCaseViewRedaction, useCaseExtractionOptional } from './caseView.js';
  export { CaseExtractionOverview, CaseNetworkGraphCard } from './caseView.js';
  export type { CaseViewActions, UseCaseViewActions, CaseViewRedaction } from './caseView.js';
  export type { UseCaseViewRedaction, CaseExtractionContext } from './caseView.js';
  export type { UseCaseExtractionOptional, CaseExtractionOverviewProps } from './caseView.js';
  export type { CaseNetworkGraphCardProps } from './caseView.js';
  export { Document } from './documents.js';
  export type { DocumentAnnotationBbox, DocumentAnnotationAllowedKinds } from './documents.js';
  export type { DocumentAnnotationRow, DocumentFilterParams, DocumentApi } from './documents.js';
  export { questionnaireApi } from './questionnaires.js';
  export type { QuestionnaireDomain, QuestionnaireTag } from './questionnaires.js';
  export type { QuestionnaireTemplate, QuestionnaireSection } from './questionnaires.js';
  export type { QuestionnaireQuestion, QuestionnaireSubject } from './questionnaires.js';
  export type { QuestionnaireResponse, QuestionnaireApi } from './questionnaires.js';
  export { Entity, EntityRegistry, Party, normalizeEntityType } from './entities.js';
  export { useEntityTypes, useEntityTemplates, FlagBadge, FlagFilter } from './entities.js';
  export { FlagManager, EntityAuditTab } from './entities.js';
  export type { EntityId, EntityRecord, EntityApi, PartyApi } from './entities.js';
  export type { NormalizeEntityType, EntityTypeOption, EntityTypeOptions } from './entities.js';
  export type { UseEntityTypesResult, UseEntityTypes } from './entities.js';
  export type { UseEntityTemplatesResult, UseEntityTemplates, FlagRecord } from './entities.js';
  export type { FlagBadgeProps, FlagFilterProps, FlagManagerProps } from './entities.js';
  export { User, WatchList } from './entities.js';
  export type { HostUser, UserApi, WatchListRecord, WatchListApi } from './entities.js';
  export type { EntityAuditTabProps } from './entities.js';
  export { SUBJECT_TYPE_CAPABILITY_ID } from './subjectTypes.js';
  export type { SubjectTypeCapabilityId, SubjectActor, SubjectResolution } from './subjectTypes.js';
  export type { SubjectTypeRegistration, SubjectTypeCapability } from './subjectTypes.js';
  export { PlaybookStepCard, buildPlaybookStepCardProps } from './intelliguide.js';
  export type { StepStatus, PlaybookStepOrigin, EvidenceRef } from './intelliguide.js';
  export type { ChecklistItem, PlaybookStepSource, PlaybookStep } from './intelliguide.js';
  export type { StepFlagState, StepTextState, CaseDocumentRef } from './intelliguide.js';
  export type { PlaybookStepCardState, PlaybookStepCardActions } from './intelliguide.js';
  export type { PlaybookStepCardProps, BuildPlaybookStepCardPropsInput } from './intelliguide.js';
  export type { BuildPlaybookStepCardProps } from './intelliguide.js';
  export { Alert, AlertDescription, AlertDialog, AlertDialogAction } from './uiPrimitives.js';
  export { AlertDialogCancel, AlertDialogContent, AlertDialogDescription } from './uiPrimitives.js';
  export { AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './uiPrimitives.js';
  export { AlertDialogTrigger, AlertTitle, Avatar, AvatarFallback } from './uiPrimitives.js';
  export { AvatarImage, Badge, Button, Card, CardContent } from './uiPrimitives.js';
  export { CardDescription, CardHeader, CardTitle, Checkbox, Collapsible } from './uiPrimitives.js';
  export { CollapsibleContent, CollapsibleTrigger, Command, CommandEmpty } from './uiPrimitives.js';
  export { CommandGroup, CommandInput, CommandItem, CommandList, Dialog } from './uiPrimitives.js';
  export { DialogContent, DialogDescription, DialogFooter, DialogHeader } from './uiPrimitives.js';
  export { DialogTitle, DialogTrigger, DropdownMenu } from './uiPrimitives.js';
  export { DropdownMenuCheckboxItem, DropdownMenuContent } from './uiPrimitives.js';
  export { DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './uiPrimitives.js';
  export { HoverCard, HoverCardContent, HoverCardTrigger, Input, Label } from './uiPrimitives.js';
  export { Popover, PopoverContent, PopoverTrigger, Progress, RadioGroup } from './uiPrimitives.js';
  export { RadioGroupItem, ScrollArea, ScrollBar, Select, SelectContent } from './uiPrimitives.js';
  export { SelectItem, SelectTrigger, SelectValue, Separator, Skeleton } from './uiPrimitives.js';
  export { Switch, Table, TableBody, TableCell, TableHead, TableHeader } from './uiPrimitives.js';
  export { TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from './uiPrimitives.js';
  export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './uiPrimitives.js';
  export { Slider } from './uiPrimitives.js';
  export type { AlertProps, AlertDescriptionProps, AlertDialogProps } from './uiPrimitives.js';
  export type { AlertDialogActionProps, AlertDialogCancelProps } from './uiPrimitives.js';
  export type { AlertDialogContentProps, AlertDialogDescriptionProps } from './uiPrimitives.js';
  export type { AlertDialogFooterProps, AlertDialogHeaderProps } from './uiPrimitives.js';
  export type { AlertDialogTitleProps, AlertDialogTriggerProps } from './uiPrimitives.js';
  export type { AlertTitleProps, AvatarProps, AvatarFallbackProps } from './uiPrimitives.js';
  export type { AvatarImageProps, BadgeProps, ButtonProps, CardProps } from './uiPrimitives.js';
  export type { CardContentProps, CardDescriptionProps, CardHeaderProps } from './uiPrimitives.js';
  export type { CardTitleProps, CheckboxProps, CollapsibleProps } from './uiPrimitives.js';
  export type { CollapsibleContentProps, CollapsibleTriggerProps } from './uiPrimitives.js';
  export type { CommandProps, CommandEmptyProps, CommandGroupProps } from './uiPrimitives.js';
  export type { CommandInputProps, CommandItemProps, CommandListProps } from './uiPrimitives.js';
  export type { DialogProps, DialogContentProps, DialogDescriptionProps } from './uiPrimitives.js';
  export type { DialogFooterProps, DialogHeaderProps, DialogTitleProps } from './uiPrimitives.js';
  export type { DialogTriggerProps, DropdownMenuProps } from './uiPrimitives.js';
  export type { DropdownMenuCheckboxItemProps, DropdownMenuContentProps } from './uiPrimitives.js';
  export type { DropdownMenuItemProps, DropdownMenuSeparatorProps } from './uiPrimitives.js';
  export type { DropdownMenuTriggerProps, HoverCardProps } from './uiPrimitives.js';
  export type { HoverCardContentProps, HoverCardTriggerProps, InputProps } from './uiPrimitives.js';
  export type { LabelProps, PopoverProps, PopoverContentProps } from './uiPrimitives.js';
  export type { PopoverTriggerProps, ProgressProps, RadioGroupProps } from './uiPrimitives.js';
  export type { RadioGroupItemProps, ScrollAreaProps, ScrollBarProps } from './uiPrimitives.js';
  export type { SelectProps, SelectContentProps, SelectItemProps } from './uiPrimitives.js';
  export type { SelectTriggerProps, SelectValueProps, SeparatorProps } from './uiPrimitives.js';
  export type { SkeletonProps, SwitchProps, TableProps, TableBodyProps } from './uiPrimitives.js';
  export type { TableCellProps, TableHeadProps, TableHeaderProps } from './uiPrimitives.js';
  export type { TableRowProps, TabsProps, TabsContentProps } from './uiPrimitives.js';
  export type { TabsListProps, TabsTriggerProps, TextareaProps } from './uiPrimitives.js';
  export type { TooltipProps, TooltipContentProps, TooltipProviderProps } from './uiPrimitives.js';
  export type { TooltipTriggerProps, SliderProps } from './uiPrimitives.js';
  export { CheckCard, PolicyCallout, PolicySection, RadioCards, RadioPills } from './widgets.js';
  export { SearchClearButton, SearchInput, SettingRow, StatePill } from './widgets.js';
  export type { PolicyCalloutLevel, CheckCardProps, PolicyCalloutProps } from './widgets.js';
  export type { PolicySectionProps, RadioCardOption, RadioCardsProps } from './widgets.js';
  export type { RadioPillOption, RadioPillsProps, SearchClearButtonProps } from './widgets.js';
  export type { SearchInputProps, StatePillKind, SettingRowProps } from './widgets.js';
  export type { StatePillProps, BufferedInputProps, BufferedTextareaProps } from './widgets.js';
  export { BufferedInput, BufferedTextarea } from './widgets.js';
  export { cn, getRiskBadgeClass, getSeverityBadgeClass, sanitizeHttpUrl, logger } from './utilities.js';
  export type { ClassValue, ClassDictionary, Cn, BadgeClassForLevel } from './utilities.js';
  export type { SanitizeHttpUrl, HostLogLevel, HostLogger } from './utilities.js';
  export { marketDataAPI } from './marketData.js';
  export type { MarketDataSearchItem, MarketDataSearchResult } from './marketData.js';
  export type { MarketDataDateRangeQuery, MarketTechnicalIndicator } from './marketData.js';
  export type { MarketIndicatorQuery, MarketDataConnectorOption } from './marketData.js';
  export type { MarketDataConnectorList, MarketDataApi } from './marketData.js';
  export { confirmDialog, confirm, useConfirm, useConfirmContext } from './feedback.js';
  export { promptDialog, toast, useToast, copyToClipboard, downloadBlob } from './feedback.js';
  export type { ConfirmDialogOptions, ConfirmDialog, Confirm, UseConfirm } from './feedback.js';
  export type { UseConfirmContext, PromptDialogInput, PromptDialog } from './feedback.js';
  export type { ToastInput, ToastHandle, Toast, ToastState, UseToast } from './feedback.js';
  export type { CopyToClipboard, DownloadBlob } from './feedback.js';
  export type { HostComponent, HostOpenProps } from './component.js';
}

declare module '@kassis/host-sdk/registries' {
  export { extensionRegistry, addonWidgetRegistry } from './registries.js';
  export type { ExtensionRegistration, ExtensionRegistry, StudioMode } from './registries.js';
  export type { WidgetStatus, AddonWidgetDefinition, AddonWidgetCategory } from './registries.js';
  export type { AddonWidgetLayoutHints, AddonWidgetLayoutHintKey } from './widgetLayout.js';
  export type { WidgetPlacementHint, ProcessDomain } from './widgetLayout.js';
  export type { AddonWidgetInstance, AddonWidgetRenderProps } from './widgetProps.js';
  export type { AddonWidgetPropertiesProps } from './widgetProps.js';
  export type { AddonWidgetRegistry } from './registries.js';
}

declare module '@kassis/host-sdk/routes' {
  export {};
}

declare module '@kassis/host-sdk/entities' {
  export { Party } from './entities.js';
  export type { PartyApi } from './entities.js';
}

declare module '@kassis/host-sdk/caseWorkspace' {
  export { Case, CaseAuditTab, CaseChatWidget, CaseCommunicationTab } from './caseWorkspace.js';
  export { CaseDocumentsTab, CaseInfoFieldRow, CaseNotesTab } from './caseWorkspace.js';
  export { useOwnerEmails, useEmailSyncOnMount } from './caseWorkspace.js';
  export { registerCommunicationDiscussionAdapter } from './caseWorkspace.js';
  export type { CaseJsonValue, CaseInvestigationLinkRef } from './caseWorkspace.js';
  export type { CaseWorkflowStepHistoryEntry, CaseActionRecord, CaseApi } from './caseWorkspace.js';
  export type { CaseAuditTabProps, CaseChatWidgetProps } from './caseWorkspace.js';
  export type { CaseCommunicationTabProps, CaseDocumentsTabProps } from './caseWorkspace.js';
  export type { CaseInfoFieldRowProps, CaseNotesTabProps } from './caseWorkspace.js';
  export type { EmailOwnerType, EmailQueryOptions, UseOwnerEmailsResult } from './caseWorkspace.js';
  export type { UseOwnerEmails, UseEmailSyncOnMount } from './caseWorkspace.js';
  export type { DiscussionApiClient } from './caseWorkspace.js';
  export type { RegisterCommunicationDiscussionAdapter } from './caseWorkspace.js';
  export { useCaseViewActions, useCaseViewRedaction, useCaseExtractionOptional } from './caseView.js';
  export { CaseExtractionOverview, CaseNetworkGraphCard } from './caseView.js';
  export type { CaseViewActions, UseCaseViewActions, CaseViewRedaction } from './caseView.js';
  export type { UseCaseViewRedaction, CaseExtractionContext } from './caseView.js';
  export type { UseCaseExtractionOptional, CaseExtractionOverviewProps } from './caseView.js';
  export type { CaseNetworkGraphCardProps } from './caseView.js';
}

declare module '@kassis/host-sdk/i18n' {
  export { registerAddonLocales, useAddonTranslation, useLocale } from './locales.js';
  export type { TranslationTree, AddonLocaleLoaders, AddonTranslationApi } from './locales.js';
  export type { RegisterAddonLocales, UseAddonTranslation, UseLocale } from './locales.js';
}

declare module '@kassis/host-sdk/risk' {
  export { riskApi, dispatchRiskSnapshotCurrent, useRiskSnapshot } from './risk.js';
  export { useRiskLandscape, useRiskPlatformFlags, isRiskPlatformGraphEnabled } from './risk.js';
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from './risk.js';
  export { EntityRiskGauge, GraphRiskBadge } from './risk.js';
  export type { RiskLevel, FactorBreakdownItem, RiskSnapshotDetail } from './risk.js';
  export type { RiskFactorBreakdownResponse, RiskSnapshotQuery } from './risk.js';
  export type { LinkedRiskLandscapeEntry, LinkedRiskLandscapeResponse, RiskApi } from './risk.js';
  export type { RiskSnapshotCurrentDetail, DispatchRiskSnapshotCurrent } from './risk.js';
  export type { UseRiskSnapshotResult, UseRiskSnapshot, RiskLandscapeQuery } from './risk.js';
  export type { UseRiskLandscapeResult, UseRiskLandscape, RiskPlatformFlags } from './risk.js';
  export type { UseRiskPlatformFlags, IsRiskPlatformGraphEnabled } from './risk.js';
  export type { ScoreToPlatformLevel, PlatformLevelBadgeClass } from './risk.js';
  export type { ResolveAmlDisplayScore, EntityRiskGaugeProps } from './risk.js';
  export type { GraphRiskBadgeProps } from './risk.js';
}

declare module '@kassis/host-sdk/risk-level' {
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from './risk.js';
  export type { RiskLevel, ScoreToPlatformLevel, PlatformLevelBadgeClass } from './risk.js';
  export type { ResolveAmlDisplayScore } from './risk.js';
}

declare module '@kassis/addon-ui' {
  export { BulkActionBar } from './workspace.js';
  export type { BulkActionBarProps } from './workspace.js';
}
