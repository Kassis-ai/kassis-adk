/**
 * Pickers backed by host reference data, and the reference data client (Kassis plan K5).
 * The host renders these with its own i18n instance.
 */
import type { ReactNode } from 'react';

import type { HostComponent } from './component.js';
import type { ApiResult, QueryParams } from './httpClient.js';

export type ReferenceRecord = Record<string, unknown>;

export interface EmployeeMultiSelectProps {
  value?: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  placeholder?: string;
  returnField?: string;
  className?: string;
}
export declare const EmployeeMultiSelect: HostComponent<EmployeeMultiSelectProps>;

export interface EmployeeSelectProps {
  value?: string;
  onChange: (value: string, employee?: ReferenceRecord) => void;
  placeholder?: string;
  returnField?: string;
  minSearchLength?: number;
  mapping?: Record<string, string>;
  batchUpdate?: (updates: Record<string, unknown>) => void;
  fullPath?: string;
  className?: string;
}
export declare const EmployeeSelect: HostComponent<EmployeeSelectProps>;

export interface OrgUnitSelectProps {
  value?: unknown;
  onChange: (value: unknown, unit?: ReferenceRecord) => void;
  unitType?: string;
  placeholder?: string;
  returnField?: string;
  className?: string;
}
export declare const OrgUnitSelect: HostComponent<OrgUnitSelectProps>;

export interface OrgUnitMultiSelectProps {
  value?: (string | number | ReferenceRecord)[];
  onChange: (value: (string | number | ReferenceRecord)[]) => void;
  unitType?: string;
  placeholder?: string;
  returnField?: string;
  className?: string;
  knownLabels?: Record<string, string>;
}
export declare const OrgUnitMultiSelect: HostComponent<OrgUnitMultiSelectProps>;

export interface JobTitleSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}
export declare const JobTitleSelect: HostComponent<JobTitleSelectProps>;

export interface CountrySelectProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  includeHighRisk?: boolean;
  className?: string;
  formAppearance?: boolean;
  label?: string;
  onCountrySelect?: (country: ReferenceRecord) => void;
  allowedCodes?: string[];
  includeAll?: boolean;
}
export declare const CountrySelect: HostComponent<CountrySelectProps>;

/** The confirm dialog component. `confirmDialog()` stays the promise-based helper. */
export interface ConfirmDialogPanelProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: ReactNode;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: string;
  icon?: ReactNode;
  isLoading?: boolean;
  children?: ReactNode;
}
export declare const ConfirmDialogPanel: HostComponent<ConfirmDialogPanelProps>;

export interface ReferenceDataClient {
  getCountries: (options?: { activeOnly?: boolean; includeHighRisk?: boolean }) => Promise<ReferenceRecord[]>;
  searchCountries: (query: string) => Promise<ReferenceRecord[]>;
  getCurrencies: (options?: { activeOnly?: boolean }) => Promise<ReferenceRecord[]>;
  listOrgUnits: (params: QueryParams) => Promise<ApiResult<unknown>>;
  [key: string]: unknown;
}
export declare const referenceDataClient: ReferenceDataClient;
export declare const getCurrencies: ReferenceDataClient['getCurrencies'];
export declare const listOrgUnits: ReferenceDataClient['listOrgUnits'];

export interface ReferenceQueryResult {
  data: unknown;
  error: Error | null;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  [key: string]: unknown;
}
export type UseOrgUnitSearch = (
  params: QueryParams,
  options?: { enabled?: boolean }
) => ReferenceQueryResult;
export declare const useOrgUnitSearch: UseOrgUnitSearch;
