/**
 * Props the host passes to an addon's Studio widget component and to its properties panel.
 * Values are declared, not implemented: the host renders the components.
 */
import type { CSSProperties } from 'react';

import type { CaseActionRecord } from './caseWorkspace.js';

/** One placed widget, as saved in the case template. */
export interface AddonWidgetInstance {
  id: string;
  /** The widget type id the template saved, which may be a legacy id. */
  type?: string;
  /** The configuration the admin set in Studio. */
  config?: Record<string, unknown>;
  /** The configuration Studio saved as the widget's defaults. */
  defaultConfig?: Record<string, unknown>;
  /** The widget's own value on the case, for widgets that capture input. */
  value?: unknown;
}

/**
 * Props the host passes to a widget component.
 * In Studio (`isEditing` or `isPreview`) there is no real case: show sample content.
 */
export interface AddonWidgetRenderProps {
  widget?: AddonWidgetInstance;
  /** The widget's configuration, already merged from `defaultConfig` and `config`. */
  config?: Record<string, unknown>;
  /** The case the widget renders on. Missing in Studio. */
  caseData?: CaseActionRecord | null;
  /** Studio is editing the template. */
  isEditing?: boolean;
  /** Studio or the case design preview is rendering the widget. */
  isPreview?: boolean;
  /** Saves `value` as the widget's value on the case. */
  onUpdateCaseData?: (widgetId: string, value: unknown) => void;
  /** Updates the placed widget in Studio, for example `{ defaultConfig }`. */
  onUpdateWidget?: (widgetId: string, update: Record<string, unknown>) => void;
  /** Size the host gives the widget's frame. */
  style?: CSSProperties;
}

/**
 * Props the host passes to a widget's Studio properties panel.
 * `config` is the widget's saved configuration; call `onChange` with the whole new value.
 */
export interface AddonWidgetPropertiesProps {
  widgetId: string;
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}
