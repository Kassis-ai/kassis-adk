/**
 * Ambient modules for the import names addon source already uses.
 * Included from the host entry. browser-externals.json stays the URL map.
 * Named re-exports: a star export inside declare module does not surface these types.
 */
declare module '@kassis/host-sdk' {
  export { HOST_SDK_VERSION } from '@kassis/addon-api/host';
  export type { HostSdkVersion } from '@kassis/addon-api/host';
  export { extensionRegistry, addonWidgetRegistry } from '@kassis/addon-api/host';
  export type { ExtensionRegistration, ExtensionRegistry, StudioMode } from '@kassis/addon-api/host';
  export type { WidgetStatus, AddonWidgetDefinition, AddonWidgetCategory } from '@kassis/addon-api/host';
  export type { AddonWidgetLayoutHints, AddonWidgetLayoutHintKey } from '@kassis/addon-api/host';
  export type { WidgetPlacementHint, ProcessDomain } from '@kassis/addon-api/host';
  export type { AddonWidgetInstance, AddonWidgetRenderProps } from '@kassis/addon-api/host';
  export type { AddonWidgetPropertiesProps } from '@kassis/addon-api/host';
  export type { AddonWidgetRegistry } from '@kassis/addon-api/host';
  export { HOST_SLOTS, settingsTabSlot, getAddonApiBase, getApiErrorMessage } from '@kassis/addon-api/host';
  export { registerHostContextNamespace, registerHostListApi } from '@kassis/addon-api/host';
  export { registerPartyCollectionSource } from '@kassis/addon-api/host';
  export type { HostSlots, SettingsTabSlot, GetAddonApiBase, GetApiErrorMessage } from '@kassis/addon-api/host';
  export type { HostCaseInfoSectionProps, HostContextAttributeOption } from '@kassis/addon-api/host';
  export type { HostContextNamespaceRegistration, RegisterHostContextNamespace } from '@kassis/addon-api/host';
  export type { HostListQueryFilters, HostListApiId, HostListApiPayload } from '@kassis/addon-api/host';
  export type { HostListApi, RegisterHostListApi, PartyListQuery } from '@kassis/addon-api/host';
  export type { PartyCollectionSource, RegisterPartyCollectionSource } from '@kassis/addon-api/host';
  export { BulkActionBar, CardSelect, getWorkspaceAppRegistration } from '@kassis/addon-api/host';
  export { registerWorkspaceApp, PinButton, ShadowMark } from '@kassis/addon-api/host';
  export type { BulkActionBarProps, CardSelectOption, CardSelectProps } from '@kassis/addon-api/host';
  export type { WorkspaceDensity, WorkspaceCardProps } from '@kassis/addon-api/host';
  export type { WorkspaceAppRegistration, GetWorkspaceAppRegistration } from '@kassis/addon-api/host';
  export type { RegisterWorkspaceApp, PinButtonProps, ShadowMarkProps } from '@kassis/addon-api/host';
  export { apiClient, apiRequest, get, post, put, patch, del, postFormData } from '@kassis/addon-api/host';
  export { HttpError, isForbiddenHttpError, client, extractDataArray } from '@kassis/addon-api/host';
  export { extractDataObject, unwrapEnvelopeData, extractEnvelopeData } from '@kassis/addon-api/host';
  export { getApiBase, getApiUrl, lazyImportWithRetry } from '@kassis/addon-api/host';
  export type { ApiResult, ApiEnvelope, ApiSuccessEnvelope } from '@kassis/addon-api/host';
  export type { JsonRequestBody, QueryParamValue, QueryParams } from '@kassis/addon-api/host';
  export type { RequestOptions, EntityClientConfig, EntityApiClient } from '@kassis/addon-api/host';
  export type { ApiRequest, HttpGet, HttpPost, HttpPut, HttpPatch, HttpDel } from '@kassis/addon-api/host';
  export type { PostFormData, IsForbiddenHttpError, HttpClient } from '@kassis/addon-api/host';
  export type { ExtractDataArray, JsonObject, ExtractDataObject } from '@kassis/addon-api/host';
  export type { UnwrapEnvelopeData, ExtractEnvelopeData, GetApiBase } from '@kassis/addon-api/host';
  export type { GetApiUrl, LazyImportWithRetry } from '@kassis/addon-api/host';
  export { registerAddonLocales, useAddonTranslation, useLocale } from '@kassis/addon-api/host';
  export type { TranslationTree, AddonLocaleLoaders, AddonTranslationApi } from '@kassis/addon-api/host';
  export type { RegisterAddonLocales, UseAddonTranslation, UseLocale } from '@kassis/addon-api/host';
  export { ApprovalStatusPanel, useApprovalInbox } from '@kassis/addon-api/host';
  export { useApprovalStatusForSubject } from '@kassis/addon-api/host';
  export type { ApprovalStatusPanelProps, ApprovalInboxItem, ApprovalInbox } from '@kassis/addon-api/host';
  export type { UseApprovalInbox, ApprovalStatusForSubject } from '@kassis/addon-api/host';
  export type { UseApprovalStatusForSubject } from '@kassis/addon-api/host';
  export { riskApi, dispatchRiskSnapshotCurrent, useRiskSnapshot } from '@kassis/addon-api/host';
  export { useRiskLandscape, useRiskPlatformFlags, isRiskPlatformGraphEnabled } from '@kassis/addon-api/host';
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from '@kassis/addon-api/host';
  export { EntityRiskGauge, GraphRiskBadge } from '@kassis/addon-api/host';
  export type { RiskLevel, FactorBreakdownItem, RiskSnapshotDetail } from '@kassis/addon-api/host';
  export type { RiskFactorBreakdownResponse, RiskSnapshotQuery } from '@kassis/addon-api/host';
  export type { LinkedRiskLandscapeEntry, LinkedRiskLandscapeResponse, RiskApi } from '@kassis/addon-api/host';
  export type { RiskSnapshotCurrentDetail, DispatchRiskSnapshotCurrent } from '@kassis/addon-api/host';
  export type { UseRiskSnapshotResult, UseRiskSnapshot, RiskLandscapeQuery } from '@kassis/addon-api/host';
  export type { UseRiskLandscapeResult, UseRiskLandscape, RiskPlatformFlags } from '@kassis/addon-api/host';
  export type { UseRiskPlatformFlags, IsRiskPlatformGraphEnabled } from '@kassis/addon-api/host';
  export type { ScoreToPlatformLevel, PlatformLevelBadgeClass } from '@kassis/addon-api/host';
  export type { ResolveAmlDisplayScore, EntityRiskGaugeProps } from '@kassis/addon-api/host';
  export type { GraphRiskBadgeProps } from '@kassis/addon-api/host';
  export { buildEchoTrackingResourceId, changesSinceStartEcho, startTrackingEcho } from '@kassis/addon-api/host';
  export { registerEchoDiffRenderer, useEchoDiff } from '@kassis/addon-api/host';
  export type { BuildEchoTrackingResourceId, EchoDiffComparisonStatus } from '@kassis/addon-api/host';
  export type { EchoStartComparison, ChangesSinceStartEcho, StartTrackingEcho } from '@kassis/addon-api/host';
  export type { EchoDiffPreview, EchoDiffTemplate, EchoDiffRendererProps } from '@kassis/addon-api/host';
  export type { EchoDiffRenderer, RegisterEchoDiffRenderer } from '@kassis/addon-api/host';
  export type { OpenEchoChangesSinceStartParams, UseEchoDiffResult } from '@kassis/addon-api/host';
  export type { UseEchoDiffOptions, UseEchoDiff } from '@kassis/addon-api/host';
  export { Case, CaseAuditTab, CaseChatWidget, CaseCommunicationTab } from '@kassis/addon-api/host';
  export { CaseDocumentsTab, CaseInfoFieldRow, CaseNotesTab } from '@kassis/addon-api/host';
  export { useOwnerEmails, useEmailSyncOnMount } from '@kassis/addon-api/host';
  export { registerCommunicationDiscussionAdapter } from '@kassis/addon-api/host';
  export type { CaseJsonValue, CaseInvestigationLinkRef } from '@kassis/addon-api/host';
  export type { CaseWorkflowStepHistoryEntry, CaseActionRecord, CaseApi, CaseCreateInput, CaseDiscussionMessage } from '@kassis/addon-api/host';
  export type { CaseAuditTabProps, CaseChatWidgetProps } from '@kassis/addon-api/host';
  export type { CaseCommunicationTabProps, CaseDocumentsTabProps } from '@kassis/addon-api/host';
  export type { CaseInfoFieldRowProps, CaseNotesTabProps } from '@kassis/addon-api/host';
  export type { EmailOwnerType, EmailQueryOptions, UseOwnerEmailsResult } from '@kassis/addon-api/host';
  export type { UseOwnerEmails, UseEmailSyncOnMount } from '@kassis/addon-api/host';
  export type { DiscussionApiClient } from '@kassis/addon-api/host';
  export type { RegisterCommunicationDiscussionAdapter } from '@kassis/addon-api/host';
  export { useCaseViewActions, useCaseViewRedaction, useCaseExtractionOptional } from '@kassis/addon-api/host';
  export { CaseExtractionOverview, CaseNetworkGraphCard } from '@kassis/addon-api/host';
  export type { CaseViewActions, UseCaseViewActions, CaseViewRedaction } from '@kassis/addon-api/host';
  export type { UseCaseViewRedaction, CaseExtractionContext } from '@kassis/addon-api/host';
  export type { UseCaseExtractionOptional, CaseExtractionOverviewProps } from '@kassis/addon-api/host';
  export type { CaseNetworkGraphCardProps } from '@kassis/addon-api/host';
  export { Document } from '@kassis/addon-api/host';
  export type { DocumentAnnotationBbox, DocumentAnnotationAllowedKinds } from '@kassis/addon-api/host';
  export type { DocumentAnnotationRow, DocumentFilterParams, DocumentApi } from '@kassis/addon-api/host';
  export { questionnaireApi } from '@kassis/addon-api/host';
  export type { QuestionnaireDomain, QuestionnaireTag } from '@kassis/addon-api/host';
  export type { QuestionnaireTemplate, QuestionnaireSection } from '@kassis/addon-api/host';
  export type { QuestionnaireQuestion, QuestionnaireSubject } from '@kassis/addon-api/host';
  export type { QuestionnaireResponse, QuestionnaireApi } from '@kassis/addon-api/host';
  export { Entity, EntityRegistry, Party, normalizeEntityType } from '@kassis/addon-api/host';
  export { useEntityTypes, useEntityTemplates, FlagBadge, FlagFilter } from '@kassis/addon-api/host';
  export { FlagManager, EntityAuditTab } from '@kassis/addon-api/host';
  export type { EntityId, EntityRecord, EntityApi, PartyApi, PartyListPage } from '@kassis/addon-api/host';
  export type { NormalizeEntityType, EntityTypeOption, EntityTypeOptions } from '@kassis/addon-api/host';
  export type { UseEntityTypesResult, UseEntityTypes } from '@kassis/addon-api/host';
  export type { UseEntityTemplatesResult, UseEntityTemplates, FlagRecord } from '@kassis/addon-api/host';
  export type { FlagBadgeProps, FlagFilterProps, FlagManagerProps } from '@kassis/addon-api/host';
  export { User, WatchList } from '@kassis/addon-api/host';
  export type { HostUser, UserApi, WatchListRecord, WatchListApi } from '@kassis/addon-api/host';
  export type { EntityAuditTabProps } from '@kassis/addon-api/host';
  export { SUBJECT_TYPE_CAPABILITY_ID } from '@kassis/addon-api/host';
  export type { SubjectTypeCapabilityId, SubjectActor, SubjectResolution } from '@kassis/addon-api/host';
  export type { SubjectTypeRegistration, SubjectTypeCapability } from '@kassis/addon-api/host';
  export { PlaybookStepCard, buildPlaybookStepCardProps } from '@kassis/addon-api/host';
  export type { StepStatus, PlaybookStepOrigin, EvidenceRef } from '@kassis/addon-api/host';
  export type { ChecklistItem, PlaybookStepSource, PlaybookStep } from '@kassis/addon-api/host';
  export type { StepFlagState, StepTextState, CaseDocumentRef } from '@kassis/addon-api/host';
  export type { PlaybookStepCardState, PlaybookStepCardActions } from '@kassis/addon-api/host';
  export type { PlaybookStepCardProps, BuildPlaybookStepCardPropsInput } from '@kassis/addon-api/host';
  export type { BuildPlaybookStepCardProps } from '@kassis/addon-api/host';
  export { Alert, AlertDescription, AlertDialog, AlertDialogAction } from '@kassis/addon-api/host';
  export { AlertDialogCancel, AlertDialogContent, AlertDialogDescription } from '@kassis/addon-api/host';
  export { AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@kassis/addon-api/host';
  export { AlertDialogTrigger, AlertTitle, Avatar, AvatarFallback } from '@kassis/addon-api/host';
  export { AvatarImage, Badge, Button, Card, CardContent } from '@kassis/addon-api/host';
  export { CardDescription, CardHeader, CardTitle, Checkbox, Collapsible } from '@kassis/addon-api/host';
  export { CollapsibleContent, CollapsibleTrigger, Command, CommandEmpty } from '@kassis/addon-api/host';
  export { CommandGroup, CommandInput, CommandItem, CommandList, Dialog } from '@kassis/addon-api/host';
  export { DialogContent, DialogDescription, DialogFooter, DialogHeader } from '@kassis/addon-api/host';
  export { DialogTitle, DialogTrigger, DropdownMenu } from '@kassis/addon-api/host';
  export { DropdownMenuCheckboxItem, DropdownMenuContent } from '@kassis/addon-api/host';
  export { DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@kassis/addon-api/host';
  export { HoverCard, HoverCardContent, HoverCardTrigger, Input, Label } from '@kassis/addon-api/host';
  export { Popover, PopoverContent, PopoverTrigger, Progress, RadioGroup } from '@kassis/addon-api/host';
  export { RadioGroupItem, ScrollArea, ScrollBar, Select, SelectContent } from '@kassis/addon-api/host';
  export { SelectItem, SelectTrigger, SelectValue, Separator, Skeleton } from '@kassis/addon-api/host';
  export { Switch, Table, TableBody, TableCell, TableHead, TableHeader } from '@kassis/addon-api/host';
  export { TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from '@kassis/addon-api/host';
  export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@kassis/addon-api/host';
  export { Slider } from '@kassis/addon-api/host';
  export type { AlertProps, AlertDescriptionProps, AlertDialogProps } from '@kassis/addon-api/host';
  export type { AlertDialogActionProps, AlertDialogCancelProps } from '@kassis/addon-api/host';
  export type { AlertDialogContentProps, AlertDialogDescriptionProps } from '@kassis/addon-api/host';
  export type { AlertDialogFooterProps, AlertDialogHeaderProps } from '@kassis/addon-api/host';
  export type { AlertDialogTitleProps, AlertDialogTriggerProps } from '@kassis/addon-api/host';
  export type { AlertTitleProps, AvatarProps, AvatarFallbackProps } from '@kassis/addon-api/host';
  export type { AvatarImageProps, BadgeProps, ButtonProps, CardProps } from '@kassis/addon-api/host';
  export type { CardContentProps, CardDescriptionProps, CardHeaderProps } from '@kassis/addon-api/host';
  export type { CardTitleProps, CheckboxProps, CollapsibleProps } from '@kassis/addon-api/host';
  export type { CollapsibleContentProps, CollapsibleTriggerProps } from '@kassis/addon-api/host';
  export type { CommandProps, CommandEmptyProps, CommandGroupProps } from '@kassis/addon-api/host';
  export type { CommandInputProps, CommandItemProps, CommandListProps } from '@kassis/addon-api/host';
  export type { DialogProps, DialogContentProps, DialogDescriptionProps } from '@kassis/addon-api/host';
  export type { DialogFooterProps, DialogHeaderProps, DialogTitleProps } from '@kassis/addon-api/host';
  export type { DialogTriggerProps, DropdownMenuProps } from '@kassis/addon-api/host';
  export type { DropdownMenuCheckboxItemProps, DropdownMenuContentProps } from '@kassis/addon-api/host';
  export type { DropdownMenuItemProps, DropdownMenuSeparatorProps } from '@kassis/addon-api/host';
  export type { DropdownMenuTriggerProps, HoverCardProps } from '@kassis/addon-api/host';
  export type { HoverCardContentProps, HoverCardTriggerProps, InputProps } from '@kassis/addon-api/host';
  export type { LabelProps, PopoverProps, PopoverContentProps } from '@kassis/addon-api/host';
  export type { PopoverTriggerProps, ProgressProps, RadioGroupProps } from '@kassis/addon-api/host';
  export type { RadioGroupItemProps, ScrollAreaProps, ScrollBarProps } from '@kassis/addon-api/host';
  export type { SelectProps, SelectContentProps, SelectItemProps } from '@kassis/addon-api/host';
  export type { SelectTriggerProps, SelectValueProps, SeparatorProps } from '@kassis/addon-api/host';
  export type { SkeletonProps, SwitchProps, TableProps, TableBodyProps } from '@kassis/addon-api/host';
  export type { TableCellProps, TableHeadProps, TableHeaderProps } from '@kassis/addon-api/host';
  export type { TableRowProps, TabsProps, TabsContentProps } from '@kassis/addon-api/host';
  export type { TabsListProps, TabsTriggerProps, TextareaProps } from '@kassis/addon-api/host';
  export type { TooltipProps, TooltipContentProps, TooltipProviderProps } from '@kassis/addon-api/host';
  export type { TooltipTriggerProps, SliderProps } from '@kassis/addon-api/host';
  export { CheckCard, PolicyCallout, PolicySection, RadioCards, RadioPills } from '@kassis/addon-api/host';
  export { SearchClearButton, SearchInput, SettingRow, StatePill } from '@kassis/addon-api/host';
  export type { PolicyCalloutLevel, CheckCardProps, PolicyCalloutProps } from '@kassis/addon-api/host';
  export type { PolicySectionProps, RadioCardOption, RadioCardsProps } from '@kassis/addon-api/host';
  export type { RadioPillOption, RadioPillsProps, SearchClearButtonProps } from '@kassis/addon-api/host';
  export type { SearchInputProps, StatePillKind, SettingRowProps } from '@kassis/addon-api/host';
  export type { StatePillProps, BufferedInputProps, BufferedTextareaProps } from '@kassis/addon-api/host';
  export { BufferedInput, BufferedTextarea } from '@kassis/addon-api/host';
  export { cn, getRiskBadgeClass, getSeverityBadgeClass, sanitizeHttpUrl, logger } from '@kassis/addon-api/host';
  export type { ClassValue, ClassDictionary, Cn, BadgeClassForLevel } from '@kassis/addon-api/host';
  export type { SanitizeHttpUrl, HostLogLevel, HostLogger } from '@kassis/addon-api/host';
  export { marketDataAPI } from '@kassis/addon-api/host';
  export type { MarketDataSearchItem, MarketDataSearchResult } from '@kassis/addon-api/host';
  export type { MarketDataDateRangeQuery, MarketTechnicalIndicator } from '@kassis/addon-api/host';
  export type { MarketIndicatorQuery, MarketDataConnectorOption } from '@kassis/addon-api/host';
  export type { MarketDataConnectorList, MarketDataApi } from '@kassis/addon-api/host';
  export { confirmDialog, confirm, useConfirm, useConfirmContext } from '@kassis/addon-api/host';
  export { promptDialog, toast, useToast, copyToClipboard, downloadBlob } from '@kassis/addon-api/host';
  export type { ConfirmDialogOptions, ConfirmDialog, Confirm, UseConfirm } from '@kassis/addon-api/host';
  export type { UseConfirmContext, PromptDialogInput, PromptDialog } from '@kassis/addon-api/host';
  export type { ToastInput, ToastHandle, Toast, ToastState, UseToast } from '@kassis/addon-api/host';
  export type { CopyToClipboard, DownloadBlob } from '@kassis/addon-api/host';
  export type { HostComponent, HostOpenProps } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/registries' {
  export { extensionRegistry, addonWidgetRegistry } from '@kassis/addon-api/host';
  export type { ExtensionRegistration, ExtensionRegistry, StudioMode } from '@kassis/addon-api/host';
  export type { WidgetStatus, AddonWidgetDefinition, AddonWidgetCategory } from '@kassis/addon-api/host';
  export type { AddonWidgetLayoutHints, AddonWidgetLayoutHintKey } from '@kassis/addon-api/host';
  export type { WidgetPlacementHint, ProcessDomain } from '@kassis/addon-api/host';
  export type { AddonWidgetInstance, AddonWidgetRenderProps } from '@kassis/addon-api/host';
  export type { AddonWidgetPropertiesProps } from '@kassis/addon-api/host';
  export type { AddonWidgetRegistry } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/routes' {
  export {};
}

declare module '@kassis/host-sdk/entities' {
  export { Party } from '@kassis/addon-api/host';
  export type { PartyApi, PartyListPage } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/caseWorkspace' {
  export { Case, CaseAuditTab, CaseChatWidget, CaseCommunicationTab } from '@kassis/addon-api/host';
  export { CaseDocumentsTab, CaseInfoFieldRow, CaseNotesTab } from '@kassis/addon-api/host';
  export { useOwnerEmails, useEmailSyncOnMount } from '@kassis/addon-api/host';
  export { registerCommunicationDiscussionAdapter } from '@kassis/addon-api/host';
  export type { CaseJsonValue, CaseInvestigationLinkRef } from '@kassis/addon-api/host';
  export type { CaseWorkflowStepHistoryEntry, CaseActionRecord, CaseApi, CaseCreateInput, CaseDiscussionMessage } from '@kassis/addon-api/host';
  export type { CaseAuditTabProps, CaseChatWidgetProps } from '@kassis/addon-api/host';
  export type { CaseCommunicationTabProps, CaseDocumentsTabProps } from '@kassis/addon-api/host';
  export type { CaseInfoFieldRowProps, CaseNotesTabProps } from '@kassis/addon-api/host';
  export type { EmailOwnerType, EmailQueryOptions, UseOwnerEmailsResult } from '@kassis/addon-api/host';
  export type { UseOwnerEmails, UseEmailSyncOnMount } from '@kassis/addon-api/host';
  export type { DiscussionApiClient } from '@kassis/addon-api/host';
  export type { RegisterCommunicationDiscussionAdapter } from '@kassis/addon-api/host';
  export { useCaseViewActions, useCaseViewRedaction, useCaseExtractionOptional } from '@kassis/addon-api/host';
  export { CaseExtractionOverview, CaseNetworkGraphCard } from '@kassis/addon-api/host';
  export type { CaseViewActions, UseCaseViewActions, CaseViewRedaction } from '@kassis/addon-api/host';
  export type { UseCaseViewRedaction, CaseExtractionContext } from '@kassis/addon-api/host';
  export type { UseCaseExtractionOptional, CaseExtractionOverviewProps } from '@kassis/addon-api/host';
  export type { CaseNetworkGraphCardProps } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/i18n' {
  export { registerAddonLocales, useAddonTranslation, useLocale } from '@kassis/addon-api/host';
  export type { TranslationTree, AddonLocaleLoaders, AddonTranslationApi } from '@kassis/addon-api/host';
  export type { RegisterAddonLocales, UseAddonTranslation, UseLocale } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/risk' {
  export { riskApi, dispatchRiskSnapshotCurrent, useRiskSnapshot } from '@kassis/addon-api/host';
  export { useRiskLandscape, useRiskPlatformFlags, isRiskPlatformGraphEnabled } from '@kassis/addon-api/host';
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from '@kassis/addon-api/host';
  export { EntityRiskGauge, GraphRiskBadge } from '@kassis/addon-api/host';
  export type { RiskLevel, FactorBreakdownItem, RiskSnapshotDetail } from '@kassis/addon-api/host';
  export type { RiskFactorBreakdownResponse, RiskSnapshotQuery } from '@kassis/addon-api/host';
  export type { LinkedRiskLandscapeEntry, LinkedRiskLandscapeResponse, RiskApi } from '@kassis/addon-api/host';
  export type { RiskSnapshotCurrentDetail, DispatchRiskSnapshotCurrent } from '@kassis/addon-api/host';
  export type { UseRiskSnapshotResult, UseRiskSnapshot, RiskLandscapeQuery } from '@kassis/addon-api/host';
  export type { UseRiskLandscapeResult, UseRiskLandscape, RiskPlatformFlags } from '@kassis/addon-api/host';
  export type { UseRiskPlatformFlags, IsRiskPlatformGraphEnabled } from '@kassis/addon-api/host';
  export type { ScoreToPlatformLevel, PlatformLevelBadgeClass } from '@kassis/addon-api/host';
  export type { ResolveAmlDisplayScore, EntityRiskGaugeProps } from '@kassis/addon-api/host';
  export type { GraphRiskBadgeProps } from '@kassis/addon-api/host';
}

declare module '@kassis/host-sdk/risk-level' {
  export { scoreToPlatformLevel, platformLevelBadgeClass, resolveAmlDisplayScore } from '@kassis/addon-api/host';
  export type { RiskLevel, ScoreToPlatformLevel, PlatformLevelBadgeClass } from '@kassis/addon-api/host';
  export type { ResolveAmlDisplayScore } from '@kassis/addon-api/host';
}

declare module '@kassis/addon-ui' {
  export { BulkActionBar } from '@kassis/addon-api/host';
  export type { BulkActionBarProps } from '@kassis/addon-api/host';
}
