/**
 * Reads what one handler gave one caller. The whole answer is read, not only its `data`: a
 * count, a facet or a refusal body can carry the record as well as a row can.
 */

const REFUSED_STATUSES = new Set([401, 403, 404]);
/**
 * What a refusal may say, as plain values only: that it is one, its code and message, and
 * what tells one request from another. `resource` and `resourceId` repeat what was asked for.
 */
const REFUSAL_FIELDS = new Set([
  'success', 'error', 'message', 'code', 'status', 'statusCode', 'name', 'stack', 'expose', 'isOperational',
  'requestId', 'correlationId', 'traceId', 'timestamp', 'path', 'resource', 'resourceId',
]);
/** What a list answer repeats from the request. It says nothing about the records. */
const PAGING_ECHO = new Set(['page', 'limit', 'pageSize', 'perPage', 'offset', 'skip', 'take']);
const PROGRAM_ERRORS = [TypeError, ReferenceError, RangeError, SyntaxError];
/** What an HTTP answer has beside its body. Anything else beside the body is read as content. */
const HTTP_FIELDS = new Set(['status', 'statusText', 'ok', 'headers']);
const CHANGE_REFUSAL_FIELDS = new Set(['status', 'reason', 'text']);

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value */
function isPlainValue(value) {
  return value === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof value);
}

/** @param {unknown} value */
export function isBlank(value) {
  if (value === undefined || value === null || value === false || value === 0 || value === '') return true;
  if (Array.isArray(value)) return value.every(isBlank);
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (value instanceof Date) return false;
  if (!isRecord(value)) return false;
  return Object.entries(value).every(([key, item]) => (PAGING_ECHO.has(key) && isPlainValue(item)) || isBlank(item));
}

/**
 * True when a refusal says no more than a code, a message and what names the request.
 * @param {unknown} body
 */
function isBareRefusal(body) {
  if (isBlank(body) || typeof body === 'string') return true;
  if (!isRecord(body) || body.success === true) return false;
  return Object.entries(body).every(([key, item]) => {
    if (isBlank(item)) return true;
    if (!REFUSAL_FIELDS.has(key)) return false;
    if (key !== 'error' || isPlainValue(item)) return isPlainValue(item);
    return isRecord(item) && Object.entries(item).every(([name, part]) => REFUSAL_FIELDS.has(name) && isPlainValue(part));
  });
}

/**
 * A refused preview or a failed apply may carry a reason and an i18n key, and nothing else.
 * @param {Record<string, unknown>} answer
 */
function isBareChangeRefusal(answer) {
  const extra = Object.keys(answer).some((key) => !CHANGE_REFUSAL_FIELDS.has(key) && !isBlank(answer[key]));
  const text = answer.text;
  const bareText = text === undefined || (isRecord(text) && Object.keys(text).every((key) => key === 'key' || isBlank(text[key])));
  return !extra && bareText && isPlainValue(answer.reason);
}

/**
 * @param {Record<string, unknown>} answer
 * @param {string} handler
 * @returns {'refused' | 'leaky' | 'broken' | null}
 */
function changeRefusal(answer, handler) {
  if (handler === 'changePreview' && answer.status === 'refused') return isBareChangeRefusal(answer) ? 'refused' : 'leaky';
  if (handler === 'changeApply' && answer.status === 'failed') {
    if (answer.reason === 'error') return 'broken';
    return isBareChangeRefusal(answer) ? 'refused' : 'leaky';
  }
  if (handler !== 'changeApplyAll' || answer.committed !== false) return null;
  const results = Array.isArray(answer.results) ? answer.results.map((row) => (isRecord(row) && isRecord(row.result) ? row.result : {})) : [];
  if (results.some((result) => result.status === 'failed' && result.reason === 'error')) return 'broken';
  const bare = results.every((result) => ['failed', 'skipped'].includes(String(result.status)) && isBareChangeRefusal(result));
  return bare && Object.keys(answer).every((key) => key === 'committed' || key === 'results') ? 'refused' : 'leaky';
}

/**
 * An HTTP answer has a numeric status and nothing else a record would have.
 * @param {Record<string, unknown>} answer
 */
function isHttpAnswer(answer) {
  return typeof answer.status === 'number' && answer.status >= 100 && answer.status < 600 && !('id' in answer);
}

/**
 * A count or a range in a response header tells of records as a `total` in the body does.
 * @param {unknown} headers a plain object, a `Headers` or a `Map`
 */
function headersTell(headers) {
  const entries = isRecord(headers) && typeof headers.entries === 'function' ? [...headers.entries()] : isRecord(headers) ? Object.entries(headers) : [];
  return entries.some(([name, value]) => /total|count|content-range/i.test(String(name)) && !/^(0|.*\/0)?$/.test(String(value).trim()));
}

/**
 * `refused`: a refusal that says no more than a code and a message. `leaky`: a refusal that
 * carries more. `nothing`: an answer with no record, count or facet in it. `broken`: a server
 * error, which proves neither.
 * @param {unknown} answer
 * @param {string} handler
 * @returns {'refused' | 'leaky' | 'nothing' | 'answered' | 'broken'}
 */
export function classifyAnswer(answer, handler) {
  if (!isRecord(answer)) return isBlank(answer) ? 'nothing' : 'answered';
  if (isHttpAnswer(answer)) {
    const bodyKey = 'body' in answer ? 'body' : 'data';
    const body = answer[bodyKey];
    const beside = Object.fromEntries(Object.entries(answer).filter(([key]) => key !== bodyKey && !HTTP_FIELDS.has(key)));
    if (REFUSED_STATUSES.has(Number(answer.status))) return isBareRefusal(body) && isBareRefusal(beside) ? 'refused' : 'leaky';
    if (Number(answer.status) >= 400) return 'broken';
    const inner = classifyAnswer(body, handler);
    return isBlank(beside) && !headersTell(answer.headers) ? inner : 'answered';
  }
  const says = ['error', 'message', 'code'].some((key) => !isBlank(answer[key]));
  if (answer.success === false && says) return isBareRefusal(answer) ? 'refused' : 'leaky';
  const refusal = changeRefusal(answer, handler);
  if (refusal) return refusal;
  const { success, ...rest } = answer;
  return isBlank(success === true ? rest : answer) ? 'nothing' : 'answered';
}

/**
 * A thrown refusal. A program error is `broken`: it refuses by accident, not by a rule.
 * @param {unknown} error
 * @returns {{ outcome: 'refused' | 'leaky' | 'broken', shown: unknown }}
 */
export function classifyThrown(error) {
  if (!(error instanceof Error)) return { outcome: isBareRefusal(error) ? 'refused' : 'leaky', shown: { thrown: error } };
  const own = /** @type {Record<string, unknown>} */ ({ ...error });
  const shown = { thrown: { ...own, name: error.name, message: error.message } };
  if (PROGRAM_ERRORS.some((kind) => error instanceof kind)) return { outcome: 'broken', shown };
  const kadk = typeof own.code === 'string' && /^KADK-\d+$/.test(own.code);
  const bare = Object.entries(own).every(([key, item]) => isBlank(item) || (REFUSAL_FIELDS.has(key) && isPlainValue(item)) || (kadk && key === 'issue'));
  return { outcome: bare ? 'refused' : 'leaky', shown };
}
