/**
 * Host schema form renderers (Kassis plan K6).
 */
import type { ReactNode } from 'react';

import type { HostComponent } from './component.js';

export type SchemaFormData = Record<string, unknown>;

export interface SchemaFormRendererProps {
  schema?: Record<string, unknown>;
  formData?: SchemaFormData;
  onChange?: (data: SchemaFormData) => void;
  showOnlyRequired?: boolean;
  sectionCard?: boolean;
  stepControls?: Record<string, unknown>;
  invalidPaths?: readonly string[];
  legacyGroups?: Record<string, unknown>[];
}
export declare const SchemaFormRenderer: HostComponent<SchemaFormRendererProps>;

export interface SchemaDetailRendererProps {
  schema?: { properties?: Record<string, Record<string, unknown>> };
  data?: SchemaFormData;
  uiConfig?: { unmappedSection?: string; hideUnmapped?: boolean };
  emptyLabel?: string;
}
export declare const SchemaDetailRenderer: HostComponent<SchemaDetailRendererProps>;

/** Where a schema form portals its step summary. */
export interface SchemaStepSummaryTargetProps {
  value: HTMLElement | null;
  children?: ReactNode;
}
export declare const SchemaStepSummaryTarget: HostComponent<SchemaStepSummaryTargetProps>;

export interface PartyFormRendererProps {
  template: Record<string, unknown>;
  data: SchemaFormData;
  onChange: (data: SchemaFormData) => void;
  isEditing?: boolean;
  validationErrors?: Record<string, unknown>;
  debouncedCheckDuplicates?: (data: SchemaFormData) => void;
  sectionCard?: boolean;
  stepControls?: Record<string, unknown>;
  invalidPaths?: readonly string[];
  renderStepGroups?: (groups: Record<string, unknown>[]) => ReactNode;
}
export declare const PartyFormRenderer: HostComponent<PartyFormRendererProps>;
