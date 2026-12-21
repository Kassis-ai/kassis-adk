/**
 * Analytics datasets an addon contributes. The host passes the viewer with every pull, and
 * the contributor returns only the rows that person may see.
 */
import { assertUserCaller, type AddonCaller } from '../context/addonCaller.js';
import type { JsonObject } from '../json.js';
import type { Tier2OwnedRecord } from './extensionContributions.js';

export type AnalyticsPullArgs = {
  datasetId: string;
  asOf?: string;
  filter?: JsonObject;
  /**
   * The person the rows are for. A host that declares `analytics.viewer` sets it on every
   * pull. A contributor that reads records refuses a pull without it (KADK-618).
   */
  viewer?: AddonCaller;
};

export type AnalyticsDataset = { datasetId: string; grain: string };

/** Host-specific: the host types rows and filters as untyped maps. */
export type AnalyticsContributorContribution = {
  id?: string;
  record?: Tier2OwnedRecord;
  contributor: {
    contributorId: string;
    datasets: AnalyticsDataset[];
    pull: (args: AnalyticsPullArgs) => Promise<JsonObject[]>;
    /** True when `pull` filters by `args.viewer` and refuses a pull without one. */
    viewerScoped?: boolean;
  };
};

export type ViewerAnalyticsPullArgs = Omit<AnalyticsPullArgs, 'viewer'>;

export type ViewerAnalyticsContributor = {
  contributorId: string;
  datasets: AnalyticsDataset[];
  /** Returns only rows `viewer` may see. */
  pull: (viewer: AddonCaller, args: ViewerAnalyticsPullArgs) => Promise<JsonObject[]>;
};

/**
 * Builds a contributor whose `pull` needs the viewer. A pull without a signed-in viewer
 * rejects with KADK-618, on any host, so a host that passes no viewer gets no rows.
 */
export function viewerScopedAnalytics(
  contributor: ViewerAnalyticsContributor
): AnalyticsContributorContribution['contributor'] {
  return {
    contributorId: contributor.contributorId,
    datasets: contributor.datasets,
    viewerScoped: true,
    pull: async (args: AnalyticsPullArgs): Promise<JsonObject[]> => {
      const { viewer, ...rest } = args;
      const caller = assertUserCaller(viewer, `analytics pull of ${args.datasetId}`);
      return contributor.pull(caller, rest);
    },
  };
}
