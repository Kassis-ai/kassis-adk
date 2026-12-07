/**
 * Registries addon pages use to publish Studio widgets and view extensions.
 * Types only. The host keeps the singletons.
 */

export interface ExtensionRegistry {
  subscribe(listener: () => void): () => void;
  getVersion(): number;
  register(
    pointName: string,
    componentOrOptions: unknown,
    metadata?: Record<string, unknown>
  ): void;
  getExtensions(pointName: string): unknown[] | undefined;
  unregisterByAddon(addonId: string): number;
  clear(): void;
}

/** Studio modes that accept an addon widget definition. */
export type StudioWidgetMode =
  | 'caseForge'
  | 'dashForge'
  | 'docForge'
  | 'dataBuilder'
  | 'pageForge';

export interface AddonWidgetDefinition {
  id: string;
  addonId: string;
  name: string;
  icon: unknown;
  category: string;
  modes: string[];
  defaultSize?: { width: number; height: number };
  defaultConfig?: Record<string, unknown>;
  description?: string;
  status?: 'functional' | 'beta' | 'placeholder';
  legacyIds?: string[];
  priority?: number;
}

export interface AddonWidgetCategoryDefinition {
  id: string;
  addonId: string;
  label: string;
  icon: unknown;
  priority?: number;
}

export interface AddonWidgetRegistry {
  registerWidget(definition: AddonWidgetDefinition, lazyComponent: unknown): void;
  registerCategory(definition: AddonWidgetCategoryDefinition): void;
  registerShortId(shortId: string, displayName: string): void;
  getWidgetsForMode(mode: string): unknown[] | undefined;
  getWidgetComponent(widgetId: string): unknown;
  getCategories(): unknown[] | undefined;
  isAddonWidget(widgetId: string): boolean;
  getAddonDisplayName(widgetId: string): string;
  unregisterByAddon(addonId: string): number;
}
