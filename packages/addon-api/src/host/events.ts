/**
 * Typed host↔addon DOM event bridge contract.
 * Implemented and served by the running host on `@kassis/host-sdk`.
 */
import type { RiskSnapshotCurrentDetail } from './risk.js';

/** Payload for `kassis:document-field-highlight`. */
export interface DocumentFieldHighlightDetail {
  documentId: string | number;
  page: number;
  find: string;
}

/** Record reference accepted by graph search highlight requests. */
export type HighlightRecordRef = string | { type?: string; id?: string | number | null };

/**
 * Payload for `kassis:search-highlight` and `investigation-highlight-records`.
 * Matches `SearchHighlightRequest` used by the Investigation Panel bridge.
 */
export interface SearchHighlightDetail {
  graphId?: string | number | null;
  recordIds?: HighlightRecordRef[];
  nodeIds?: string[];
  connectionIds?: string[];
  label?: string;
  kind?: string;
  id?: string | number;
  ids?: Array<string | number>;
  query?: string;
  [key: string]: unknown;
}

/**
 * Payload for `kassis:risk:snapshot-current`.
 * Extends {@link RiskSnapshotCurrentDetail} with optional snapshot summary fields
 * dispatched by the host risk hook without breaking the existing interface.
 */
export type RiskSnapshotEventDetail = RiskSnapshotCurrentDetail & {
  domain?: string;
  version?: number;
  score?: number;
  level?: string;
};

/** Payload for `kassis:settings:date-format`. */
export interface DateFormatChangedDetail {
  dateFormat: string;
}

/** Map of every typed host↔addon bridge event name to its payload type. */
export interface HostEventMap {
  'investigation-graph-undo': void;
  'investigation-graph-redo': void;
  'kassis:document-field-highlight': DocumentFieldHighlightDetail;
  'kassis:search-highlight': SearchHighlightDetail;
  'investigation-highlight-records': SearchHighlightDetail;
  'kassis-look-changed': void;
  'kassis:addons-ready': void;
  'kassis:risk:snapshot-current': RiskSnapshotEventDetail;
  'kassis:settings:date-format': DateFormatChangedDetail;
}

/** Event names supported by {@link HostEventBus}. */
export type HostEventName = keyof HostEventMap;

/** Listener callback signature for a given {@link HostEventName}. */
export type HostEventHandler<K extends HostEventName> =
  HostEventMap[K] extends void ? () => void : (detail: HostEventMap[K]) => void;

/** Typed publish/subscribe bridge for host↔addon window events. */
export interface HostEventBus {
  emit<K extends HostEventName>(
    ...args: HostEventMap[K] extends void ? [event: K] : [event: K, detail: HostEventMap[K]]
  ): void;
  on<K extends HostEventName>(event: K, handler: HostEventHandler<K>): () => void;
}

/** Typed host↔addon DOM event bridge. Served at runtime by the host. */
export declare const hostEvents: HostEventBus;
