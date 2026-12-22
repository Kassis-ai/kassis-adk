/**
 * What a record type gives the search agent beyond its own search handler: how past records
 * ended (outcome counts), and text for the shared search index. Both are optional and both
 * name one of the addon's manifest `resourceTypes`.
 */
import type { AddonCaller } from '../context/addonCaller.js';
import type { AddonPrincipal } from '../context/addonIdentity.js';

/** One record of a declared record type. */
export type RecordRef = {
  readonly resourceType: string;
  readonly id: string;
};

/** A code the type can return, with the i18n key the host shows for it. Never free text. */
export type OutcomeCode = {
  readonly code: string;
  readonly labelKey: string;
};

export type OutcomeCountsQuery = {
  /** Count only records linked to these. Absent: every record the caller may open. */
  readonly related?: readonly RecordRef[];
  /** Inclusive `YYYY-MM-DD` bounds on the day the record ended. */
  readonly from?: string;
  readonly to?: string;
  /** Most groups to return. The host sets it. */
  readonly limit: number;
};

/** `outcome` and `reason` are declared codes. A name or a narrative is never returned here. */
export type OutcomeCount = {
  readonly outcome: string;
  readonly reason: string | null;
  readonly count: number;
};

export type OutcomeCountsResult = {
  /** Ended records the caller may open and that match the query. */
  readonly total: number;
  readonly groups: readonly OutcomeCount[];
  /** True when groups past `limit` were left out. `total` still counts them. */
  readonly truncated: boolean;
};

/**
 * Counts as the caller. The addon applies its own access rule, so a record the caller cannot
 * open is not counted and does not change `total`. The host never caches a result for
 * another user.
 */
export type OutcomeCountsHandler = (
  caller: AddonCaller,
  query: OutcomeCountsQuery
) => Promise<OutcomeCountsResult>;

export type OutcomeCountsContribution = {
  /** One of the addon's manifest `resourceTypes`. */
  readonly resourceType: string;
  /** Every outcome code `count` can return. */
  readonly outcomes: readonly OutcomeCode[];
  /** Every reason code `count` can return. Omit when the type records no reason. */
  readonly reasons?: readonly OutcomeCode[];
  readonly count: OutcomeCountsHandler;
};

export type IndexPassage = {
  /** Stable inside the record. The host replaces the passage that has the same key. */
  readonly key: string;
  readonly text: string;
  /** Field or section the text came from, for example `closure_note`. */
  readonly field?: string;
  readonly page?: number;
  /** BCP 47 tag when the addon knows it. */
  readonly language?: string;
};

/**
 * The text of one record. The host stores it with `record` and stores no access decision:
 * before a passage is shown or sent to a model, the host asks the record type's own access
 * check for the reading user, and the same for every record in `alsoRequires`.
 */
export type IndexRecordText = {
  readonly record: RecordRef;
  readonly status: string | null;
  /** ISO timestamps. */
  readonly createdAt: string | null;
  readonly updatedAt: string;
  readonly endedAt?: string | null;
  /** Changes whenever a passage changes. The host skips a record whose hash it already holds. */
  readonly contentHash: string;
  readonly passages: readonly IndexPassage[];
  /** Records the reader must also be able to open, for example the deal that owns a document. */
  readonly alsoRequires?: readonly RecordRef[];
};

export type IndexChangedQuery = {
  /** Null on the first call. */
  readonly cursor: string | null;
  readonly limit: number;
};

export type IndexChangedPage = {
  /** Ids changed or removed since the cursor, oldest first. */
  readonly ids: readonly string[];
  /** Null when nothing is left. */
  readonly nextCursor: string | null;
};

/**
 * Text for the shared search index, pulled by the host. The host calls `read` after the
 * type's declared `events.changed` event and during catch-up, with the addon's service
 * principal. It never calls it for a record type whose manifest `searchIndex` is not `copy`.
 */
export type IndexTextContribution = {
  /** One of the addon's manifest `resourceTypes`, declared with `searchIndex: 'copy'`. */
  readonly resourceType: string;
  /**
   * Text of the named records. An id left out of the answer is gone or holds no text, and
   * the host removes its passages.
   */
  readonly read: (
    principal: AddonPrincipal,
    ids: readonly string[]
  ) => Promise<readonly IndexRecordText[]>;
  readonly listChanged: (
    principal: AddonPrincipal,
    query: IndexChangedQuery
  ) => Promise<IndexChangedPage>;
};
