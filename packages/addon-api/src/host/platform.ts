/**
 * Host platform services addons call or register into (Kassis plan K4).
 */
import type { JsonRequestBody } from './httpClient.js';
import type { HostListApi } from './slots.js';

/** The host list API, as `registerHostListApi` stores it. */
export declare const listManagementApi: HostListApi;

export interface SettingsService {
  get: (path: string) => unknown;
  getAll: () => Record<string, unknown>;
  set: (path: string, value: JsonRequestBody) => Promise<boolean>;
  setMany: (entries: { path: string; value: JsonRequestBody }[]) => Promise<boolean>;
  delete: (path: string) => Promise<void>;
  hydrateFromServer: (prefix?: string) => Promise<void>;
  [key: string]: unknown;
}
export declare const settingsService: SettingsService;

/** The host i18next instance; addons translate with `useAddonTranslation` first. */
export interface HostI18n {
  t: (key: string, options?: Record<string, unknown>) => string;
  language: string;
  changeLanguage: (language: string) => Promise<unknown>;
  [key: string]: unknown;
}
export type GetI18n = () => HostI18n;
export declare const getI18n: GetI18n;

export type HostGraphId = string | number;
export type HostGraphRecord = Record<string, unknown>;

export interface HostGraphApi {
  get: (id: HostGraphId) => Promise<HostGraphRecord>;
  create: (data: Record<string, unknown>) => Promise<HostGraphRecord>;
  update: (id: HostGraphId, data: Record<string, unknown>) => Promise<HostGraphRecord>;
  delete: (id: HostGraphId) => Promise<unknown>;
  [key: string]: unknown;
}
export type RegisterHostGraphApi = (api: HostGraphApi) => () => void;
export declare const registerHostGraphApi: RegisterHostGraphApi;

export type RegisterHostRiskCalculation = <TParams, TResult>(
  hook: (params: TParams) => TResult
) => () => void;
export declare const registerHostRiskCalculation: RegisterHostRiskCalculation;
