/**
 * Declarative layout and scoping hints for a Studio widget.
 * The host reads them; an addon never computes grid positions itself.
 */

/**
 * Where the host places a widget's card when it fits the case layout to content.
 * - `lead`: beside the case description, at the top of the case view.
 * - `start`: in the first rows, before cards without a hint.
 * - `auto`: after `start` cards, in the order the template gives.
 * - `end`: after `auto` cards and before cards that declare no layout hints.
 */
export type WidgetPlacementHint = 'lead' | 'start' | 'auto' | 'end';

/**
 * Bento layout hints. Every field is optional; the host keeps its default for a missing one.
 * A user's own layout, and a position an admin pins, always win over these hints.
 */
export interface AddonWidgetLayoutHints {
  /** Columns the card takes when the host fits it, out of the 12 columns of the
   * host's widest breakpoint. The host scales it for narrower breakpoints. */
  defaultSpan?: number;
  /** Fewest columns the card can take before the host stacks it at full width. */
  minSpan?: number;
  /** Width divided by height. `1` keeps the card square; the host derives the height. */
  aspectRatio?: number;
  /** Where the host places the card. Defaults to `auto`. */
  placementHint?: WidgetPlacementHint;
  /** The widget draws its own title bar, so the host hides the card header. */
  hasOwnHeader?: boolean;
}

/** The field names of {@link AddonWidgetLayoutHints}, for host conformance and validation. */
export type AddonWidgetLayoutHintKey = keyof AddonWidgetLayoutHints;

/**
 * A process domain slug, such as `fincrime` or `hr-misconduct`.
 * Lowercase letters, digits and hyphens. The tenant defines which domains exist.
 */
export type ProcessDomain = string;
