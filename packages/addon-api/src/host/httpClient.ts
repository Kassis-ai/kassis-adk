import type { ComponentType } from 'react';

export interface ApiResult<T = unknown> {
  data: T;
}

export type ApiEnvelope<T = unknown> = {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
  [key: string]: unknown;
};

export type ApiSuccessEnvelope<T> = ApiEnvelope<T>;

export type JsonRequestBody = Record<string, unknown> | unknown[] | string | number | boolean | null;

export type QueryParamValue = string | number | boolean | null | undefined;

export type QueryParams = Record<string, QueryParamValue>;

export interface RequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  query?: QueryParams;
}

export interface EntityClientConfig {
  data?: JsonRequestBody;
  headers?: Record<string, string>;
  params?: QueryParams;
}

export interface EntityApiClient {
  get<T = unknown>(url: string, config?: EntityClientConfig): Promise<{ data: T }>;
  post<T = unknown>(url: string, body?: JsonRequestBody, config?: EntityClientConfig): Promise<{ data: T }>;
  put<T = unknown>(url: string, body?: JsonRequestBody, config?: EntityClientConfig): Promise<{ data: T }>;
  postFormData<T = unknown>(url: string, formData: FormData, config?: EntityClientConfig): Promise<{ data: T }>;
  patch<T = unknown>(url: string, body?: JsonRequestBody, config?: EntityClientConfig): Promise<{ data: T }>;
  delete<T = Record<string, unknown>>(url: string, config?: EntityClientConfig): Promise<{ data: T }>;
}

export declare const apiClient: EntityApiClient;

export type ApiRequest = {
  <T = unknown>(path: string): Promise<ApiResult<T>>;
  <T = unknown>(path: string, options: RequestOptions & { raw?: false }): Promise<ApiResult<T>>;
  (path: string, options: RequestOptions & { raw: true }): Promise<Response>;
};

export declare const apiRequest: ApiRequest;

export type HttpGet = <T = unknown>(path: string, options?: RequestOptions) => Promise<ApiResult<T>>;

export declare const get: HttpGet;

export type HttpPost = <T = unknown>(
  path: string,
  body?: JsonRequestBody,
  options?: RequestOptions
) => Promise<ApiResult<T>>;

export declare const post: HttpPost;

export type HttpPut = <T = unknown>(
  path: string,
  body?: JsonRequestBody,
  options?: RequestOptions
) => Promise<ApiResult<T>>;

export declare const put: HttpPut;

export type HttpPatch = <T = unknown>(
  path: string,
  body?: JsonRequestBody,
  options?: RequestOptions
) => Promise<ApiResult<T>>;

export declare const patch: HttpPatch;

export type HttpDel = <T = unknown>(
  path: string,
  options?: RequestOptions & { body?: JsonRequestBody | string }
) => Promise<ApiResult<T>>;

export declare const del: HttpDel;

export type PostFormData = <T = unknown>(
  path: string,
  formData: FormData,
  options?: RequestOptions
) => Promise<ApiResult<T>>;

export declare const postFormData: PostFormData;

export declare class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data: unknown;
  constructor(status: number, statusText: string, data: unknown);
}

export type IsForbiddenHttpError = (error: unknown) => boolean;

export declare const isForbiddenHttpError: IsForbiddenHttpError;

export interface HttpClient {
  get: HttpGet;
  post: HttpPost;
  put: HttpPut;
  patch: HttpPatch;
  del: HttpDel;
  postFormData: PostFormData;
  request: ApiRequest;
  HttpError: typeof HttpError;
}

export declare const client: HttpClient;

export type ExtractDataArray = (payload: unknown) => unknown[];

export declare const extractDataArray: ExtractDataArray;

export type JsonObject = { [key: string]: JsonRequestBody };

export type ExtractDataObject = (payload: unknown) => Record<string, unknown>;

export declare const extractDataObject: ExtractDataObject;

export type UnwrapEnvelopeData = <T = unknown>(payload: unknown) => T | undefined;

export declare const unwrapEnvelopeData: UnwrapEnvelopeData;

export type ExtractEnvelopeData = <T>(
  // ApiEnvelope<T> already covers { data: T }. Only the double wrapper needs its own branch.
  response: { data: ApiEnvelope<T> } | ApiEnvelope<T> | T
) => T | undefined;

export declare const extractEnvelopeData: ExtractEnvelopeData;

export type GetApiBase = () => string;

export declare const getApiBase: GetApiBase;

export type GetApiUrl = (path: string) => string;

export declare const getApiUrl: GetApiUrl;

export type LazyImportWithRetry = <T extends { default: ComponentType<Record<string, unknown>> }>(
  importer: () => Promise<T>,
  key: string,
  options?: { storage?: Storage | null; reload?: () => void }
) => Promise<T>;

export declare const lazyImportWithRetry: LazyImportWithRetry;
