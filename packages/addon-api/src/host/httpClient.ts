/**
 * HTTP client, verbs, envelope parsers, and the lazy page loader.
 */

export type JsonRequestBody =
  | Record<string, unknown>
  | unknown[]
  | string
  | number
  | boolean
  | null;

export type QueryParamValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number | boolean>;

export interface QueryParams {
  [key: string]: QueryParamValue;
}

export type ParseAs = 'json' | 'text' | 'blob' | 'arrayBuffer';

export interface HttpRequestOptions {
  timeout?: number;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  body?: JsonRequestBody;
  params?: QueryParams;
  raw?: boolean;
  parseAs?: ParseAs;
  credentials?: RequestCredentials;
}

export interface ApiResult<T = unknown> {
  data: T;
}

export interface ApiEnvelope<T = unknown> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
  [key: string]: unknown;
}

export type ApiSuccessEnvelope<T> = ApiEnvelope<T>;

export interface HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data: unknown;
}

export interface HttpErrorConstructor {
  new (status: number, statusText: string, data: unknown): HttpError;
}

export interface IsForbiddenHttpError {
  (error: unknown): boolean;
}

export interface EntityClientConfig {
  params?: QueryParams;
  headers?: Record<string, string>;
  timeout?: number;
  data?: JsonRequestBody;
  signal?: AbortSignal;
  responseType?: 'json' | 'text' | 'blob' | 'arraybuffer';
}

export interface EntityApiClient {
  get<T = unknown>(url: string, config?: EntityClientConfig): Promise<ApiResult<T>>;
  post<T = unknown>(
    url: string,
    body?: JsonRequestBody,
    config?: EntityClientConfig
  ): Promise<ApiResult<T>>;
  put<T = unknown>(
    url: string,
    body?: JsonRequestBody,
    config?: EntityClientConfig
  ): Promise<ApiResult<T>>;
  patch<T = unknown>(
    url: string,
    body?: JsonRequestBody,
    config?: EntityClientConfig
  ): Promise<ApiResult<T>>;
  postFormData<T = unknown>(
    url: string,
    formData: FormData,
    config?: EntityClientConfig
  ): Promise<ApiResult<T>>;
  delete<T = Record<string, unknown>>(
    url: string,
    config?: EntityClientConfig
  ): Promise<ApiResult<T>>;
}

export interface HttpGet {
  <T = unknown>(path: string, options?: HttpRequestOptions): Promise<ApiResult<T>>;
}

export interface HttpPost {
  <T = unknown>(
    path: string,
    body?: JsonRequestBody,
    options?: HttpRequestOptions
  ): Promise<ApiResult<T>>;
}

export interface HttpPut {
  <T = unknown>(
    path: string,
    body?: JsonRequestBody,
    options?: HttpRequestOptions
  ): Promise<ApiResult<T>>;
}

export interface HttpPatch {
  <T = unknown>(
    path: string,
    body?: JsonRequestBody,
    options?: HttpRequestOptions
  ): Promise<ApiResult<T>>;
}

export interface HttpDel {
  <T = unknown>(
    path: string,
    options?: HttpRequestOptions & { body?: JsonRequestBody | string }
  ): Promise<ApiResult<T>>;
}

export interface PostFormData {
  <T = unknown>(
    path: string,
    formData: FormData,
    options?: HttpRequestOptions
  ): Promise<ApiResult<T>>;
}

export interface ApiRequest {
  <T = unknown>(path: string, options?: HttpRequestOptions): Promise<ApiResult<T>>;
  (path: string, options: HttpRequestOptions & { raw: true }): Promise<Response>;
}

export interface HttpClient {
  get: HttpGet;
  post: HttpPost;
  put: HttpPut;
  patch: HttpPatch;
  del: HttpDel;
  postFormData: PostFormData;
  request: ApiRequest;
  HttpError: HttpErrorConstructor;
}

export interface ExtractDataArray {
  (payload: unknown): unknown[];
}

export interface ExtractDataObject {
  (payload: unknown): Record<string, unknown>;
}

export interface UnwrapEnvelopeData {
  <T = unknown>(payload: unknown): T | undefined;
}

export interface ExtractEnvelopeData {
  <T>(response: { data: ApiEnvelope<T> | T } | ApiEnvelope<T> | T): T | undefined;
}

export interface GetApiBase {
  (): string;
}

export interface GetApiUrl {
  (path: string): string;
}

export interface LazyImportRetryOptions {
  storage?: Storage | null;
  reload?: () => void;
}

export interface LazyImportWithRetry {
  <T>(importer: () => Promise<T>, key: string, options?: LazyImportRetryOptions): Promise<T>;
}
