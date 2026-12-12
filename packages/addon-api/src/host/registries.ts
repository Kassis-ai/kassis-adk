export interface ExtensionRegistration {
  component?: unknown;
  id?: string;
  priority?: number;
  label?: string;
  addon?: string;
  addonId?: string;
  permissions?: readonly string[];
}

/** Studio and page extension points addons register into. */
export interface ExtensionRegistry {
  subscribe(listener: () => void): () => void;
  getVersion(): number;
  register(pointName: string, componentOrOptions: unknown, metadata?: Record<string, unknown>): void;
  getExtensions(pointName: string): readonly ExtensionRegistration[] | undefined;
  unregisterByAddon(addonId: string): number;
  clear(): void;
}

export declare const extensionRegistry: ExtensionRegistry;

import type { AddonWidgetLayoutHints, ProcessDomain } from './widgetLayout.js';

/** Studio designers that accept addon widgets. Data flows are built in Piper, not Studio. */
export type StudioMode = 'caseForge' | 'dashForge' | 'docForge' | 'pageForge';

export type WidgetStatus = 'functional' | 'beta' | 'placeholder';

export interface AddonWidgetDefinition {
  id: string;
  addonId: string;
  name: string;
  icon: unknown;
  category: string;
  modes: readonly StudioMode[];
  defaultSize?: { width: number; height: number };
  defaultConfig?: Record<string, unknown>;
  description?: string;
  status?: WidgetStatus;
  /** Earlier ids saved templates may still use. The host resolves each to `id`. */
  legacyIds?: readonly string[];
  priority?: number;
  /** Bento layout hints the host reads when it fits a case layout to content. */
  layout?: AddonWidgetLayoutHints;
  /**
   * Process domains whose Studio toolbox and New Case flow offer this widget.
   * Missing or empty: every domain. Saved templates keep resolving the widget either way.
   */
  domains?: readonly ProcessDomain[];
}

export interface AddonWidgetCategory {
  id: string;
  addonId: string;
  label: string;
  icon: unknown;
  priority?: number;
}

/**
 * Studio widget registration. The lazy component is a React node factory.
 * The optional properties component is a lazy React component the Studio properties
 * panel renders with `AddonWidgetPropertiesProps`. Without one, Studio shows no settings.
 */
export interface AddonWidgetRegistry {
  registerWidget(
    definition: AddonWidgetDefinition,
    lazyComponent: unknown,
    lazyPropertiesComponent?: unknown
  ): void;
  registerCategory(definition: AddonWidgetCategory): void;
  registerShortId(shortId: string, displayName: string): void;
  getWidgetsForMode(mode: string): readonly ExtensionRegistration[] | undefined;
  getWidgetComponent(widgetId: string): unknown;
  getCategories(): readonly ExtensionRegistration[] | undefined;
  isAddonWidget(widgetId: string): boolean;
  getAddonDisplayName(widgetId: string): string;
  unregisterByAddon(addonId: string): number;
}

export declare const addonWidgetRegistry: AddonWidgetRegistry;
