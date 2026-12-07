/**
 * Investigation subject types. Core registers case and entity.
 * Addons register more through the host capability.
 */

export type SubjectTypeCapabilityId = 'investigations.subjectTypes';

export interface SubjectActor {
  id?: string | number;
  email?: string;
  permissions?: string[];
  department_ids?: number[];
  jurisdiction_codes?: string[];
}

/** `exists` is false when the type is unregistered, the ref is malformed, or the row is gone. */
export interface SubjectResolution {
  label: string;
  href: string | null;
  exists: boolean;
}

export interface SubjectTypeRegistration {
  key: string;
  resolve(ref: string): Promise<SubjectResolution>;
  canAccess(user: SubjectActor, ref: string): Promise<boolean>;
}

/**
 * Host capability `investigations.subjectTypes`.
 * `resolve` and `canAccess` for an unregistered key do not throw.
 */
export interface SubjectTypeCapability {
  register(input: SubjectTypeRegistration): () => void;
  resolve(key: string, ref: string): Promise<SubjectResolution>;
  canAccess(key: string, user: SubjectActor, ref: string): Promise<boolean>;
  has(key: string): boolean;
}
