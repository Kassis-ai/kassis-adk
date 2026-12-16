/**
 * Host page URLs, record navigation and graph layout constants (Kassis plan K2).
 */
import type { HostComponent } from './component.js';

export type CreatePageUrl = (pageName: string) => string;
export declare const createPageUrl: CreatePageUrl;

export type CreateCaseUrl = (caseId: string | number, options?: { edit?: boolean }) => string;
export declare const createCaseUrl: CreateCaseUrl;

export type CreateInvestigationUrl = (investigationId: string | number) => string;
export declare const createInvestigationUrl: CreateInvestigationUrl;

export interface NavigationControlsProps {
  currentIndex?: number;
  totalCount?: number;
  onPrevious?: () => void;
  onNext?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
  backUrl?: string;
  backLabel?: string;
  entityName?: string;
}
export declare const NavigationControls: HostComponent<NavigationControlsProps>;

/** Investigation graph canvas measurements, in pixels. */
export interface HostGraphLayout {
  CELL_WIDTH: number;
  CELL_HEIGHT: number;
  BASE_X: number;
  BASE_Y: number;
  ENTITY_SPACING: number;
  CANVAS_MARGIN: number;
  CANVAS_MARGIN_LARGE: number;
  CONTEXT_MENU_WIDTH: number;
  CONTEXT_MENU_HEIGHT: number;
  CONTEXT_MENU_OFFSET: number;
  CONTEXT_MENU_PADDING: number;
}
export declare const LAYOUT: HostGraphLayout;
