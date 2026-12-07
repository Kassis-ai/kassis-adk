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

export type StudioMode = 'caseForge' | 'dashForge' | 'docForge' | 'dataBuilder' | 'pageForge';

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
  legacyIds?: readonly string[];
  priority?: number;
}

export interface AddonWidgetCategory {
  id: string;
  addonId: string;
  label: string;
  icon: unknown;
  priority?: number;
}

/** Studio widget registration. The lazy component is a React node factory. */
export interface AddonWidgetRegistry {
  registerWidget(definition: AddonWidgetDefinition, lazyComponent: unknown): void;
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
