export type SubjectTypeCapabilityId = 'investigations.subjectTypes';

export declare const SUBJECT_TYPE_CAPABILITY_ID: SubjectTypeCapabilityId;

export interface SubjectActor {
  id?: string | number;
  email?: string;
  permissions?: string[];
  department_ids?: number[];
  jurisdiction_codes?: string[];
}

export interface SubjectResolution {
  label: string;
  href: string | null;
  exists: boolean;
}

export interface SubjectTypeRegistration {
  key: string;
  resolve: (ref: string) => Promise<SubjectResolution>;
  canAccess: (user: SubjectActor, ref: string) => Promise<boolean>;
}

export interface SubjectTypeCapability {
  register: (input: SubjectTypeRegistration) => () => void;
  resolve: (key: string, ref: string) => Promise<SubjectResolution>;
  canAccess: (key: string, user: SubjectActor, ref: string) => Promise<boolean>;
  has: (key: string) => boolean;
}
