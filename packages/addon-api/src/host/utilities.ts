/**
 * Small host helpers: class names, semantic badge colours, safe links and client logging.
 */

export type ClassValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | ClassDictionary
  | ClassValue[];
export type ClassDictionary = Record<string, unknown>;

/** Joins class names and resolves conflicting Tailwind classes, last one wins. */
export type Cn = (...inputs: ClassValue[]) => string;
export declare const cn: Cn;

/** Badge classes for a level such as `low`, `medium`, `high` or `critical`. Unknown levels get the `none` badge. */
export type BadgeClassForLevel = (level: string | null | undefined) => string;
export declare const getRiskBadgeClass: BadgeClassForLevel;
export declare const getSeverityBadgeClass: BadgeClassForLevel;

/**
 * Returns the normalized URL when it is safe to render as a link from data, else `null`.
 * A relative URL resolves against the page. Production accepts only `https`.
 */
export type SanitizeHttpUrl = (url: unknown) => string | null;
export declare const sanitizeHttpUrl: SanitizeHttpUrl;

export type HostLogLevel = 'error' | 'warn' | 'info' | 'debug';

/** Writes to the browser console in development and forwards to the host's client log. Never throws. */
export type HostLogger = Record<
  HostLogLevel,
  (message: string, meta?: Record<string, unknown>) => void
>;
export declare const logger: HostLogger;
