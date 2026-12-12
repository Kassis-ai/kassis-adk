/**
 * Case View context for a widget the host renders inside a case.
 * Outside Case View (Studio, previews) the hooks return their empty values.
 */
import type { ReactNode } from 'react';

import type { CaseActionRecord } from './caseWorkspace.js';

/** Case actions the case holder offers to widgets. Each one is missing when not offered. */
export interface CaseViewActions {
  /** Builds the case network graph from the case's entities. */
  onGenerateGraph?: () => void | Promise<void>;
  /** Reloads the case's entities. */
  onRefreshEntities?: () => void | Promise<void>;
  /** Changes when the user asks to run extraction again. */
  extractionTrigger?: number;
  isGeneratingGraph?: boolean;
}

export type UseCaseViewActions = () => CaseViewActions;
export declare const useCaseViewActions: UseCaseViewActions;

/** Whether the case shows redacted content. A widget must not offer local actions then. */
export interface CaseViewRedaction {
  isRedacted: boolean;
}

export type UseCaseViewRedaction = () => CaseViewRedaction;
export declare const useCaseViewRedaction: UseCaseViewRedaction;

/** The case's document extraction, inside a case that supports it. */
export interface CaseExtractionContext {
  /** The host's extraction session. Opaque to addons: check that it exists, do not read it. */
  session: object;
  /** Starts extraction for the case. */
  activate: () => void;
  /** Runs extraction again. */
  requestRegenerate: () => void;
}

/** Returns `null` outside a case that supports extraction. */
export type UseCaseExtractionOptional = () => CaseExtractionContext | null;
export declare const useCaseExtractionOptional: UseCaseExtractionOptional;

export interface CaseExtractionOverviewProps {
  title?: string;
  /** Shows sample content instead of the case's extraction. */
  preview?: boolean;
  description?: string;
  narrative?: string;
  caseId?: string | number;
  customData?: CaseActionRecord['custom_data'];
  /** Rendered in the overview's network graph panel. */
  networkGraph?: ReactNode;
}

/** The case's extracted entities, transactions and locations, with its description. */
export declare function CaseExtractionOverview(input: CaseExtractionOverviewProps): ReactNode;

export interface CaseNetworkGraphCardProps {
  caseData?: { id?: string | number } | null;
  graphId?: string | number | null;
  config?: { height?: number; fillContainer?: boolean };
  className?: string;
  onGenerateGraph?: () => void | Promise<void>;
  isGeneratingGraph?: boolean;
}

/** The case network graph, from the addon that fills the `case.network-graph` slot. */
export declare function CaseNetworkGraphCard(input: CaseNetworkGraphCardProps): ReactNode;
