/**
 * Closed vocabularies for manifest v2 fields that are also enforced in addon-manifest.v2.schema.json.
 * Keep schema $defs enums in sync with these arrays (see manifestV2Validation.test.ts).
 */

/** Short ids for `ctx.extend.*` registrations declared in manifest `extends[]`. */
export const MANIFEST_EXTEND_POINT_IDS = [
  'analyticsContributor',
  'approvable',
  'approvableFields',
  'auditSubject',
  'automationAction',
  'automationFields',
  'automationTrigger',
  'changeOperation',
  'communicable',
  'deletable',
  'documentable',
  'echoStrategy',
  'employeeDirectory',
  'flaggable',
  'graphRiskMirror',
  'importQuestionnairePack',
  'indexText',
  'investigationDomain',
  'investigationTemplate',
  'licenseFeatures',
  'linkable',
  'outcomeCounts',
  'predictionCapability',
  'questionnaireDomain',
  'questionnaireDomainAdapter',
  'recordAccess',
  'riskFactors',
  'shutdownHook',
] as const;

export type ManifestExtendPointId = (typeof MANIFEST_EXTEND_POINT_IDS)[number];

/** Codex seal levels (tenant policy keys under resources.sensitivity.<level>.*). */
export const MANIFEST_RESOURCE_SENSITIVITY_LEVELS = [
  'standard',
  'confidential',
  'mnpi',
] as const;

export type ManifestResourceSensitivity = (typeof MANIFEST_RESOURCE_SENSITIVITY_LEVELS)[number];

/** Seal levels whose text is never copied into the shared index or sent to a model. */
export const MANIFEST_SEALED_SENSITIVITY_LEVELS: readonly ManifestResourceSensitivity[] = ['mnpi'];

/**
 * How the shared search index reaches a record type. `copy`: the host pulls passages from the
 * addon. `inPlace`: the type is searched through the addon and nothing is copied. `none`: the
 * type is not indexed. A type that declares nothing is `none`.
 */
export const MANIFEST_SEARCH_INDEX_MODES = ['copy', 'inPlace', 'none'] as const;

export type ManifestSearchIndexMode = (typeof MANIFEST_SEARCH_INDEX_MODES)[number];
