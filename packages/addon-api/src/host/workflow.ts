/**
 * Template validation and compliance scores (Kassis plan K9).
 */
export interface TemplateValidationResult {
  isValid: boolean;
  errors: Record<string, unknown>;
}
export declare const validateTemplateData: (
  template: unknown,
  data: Record<string, unknown>
) => TemplateValidationResult;

export interface ComplianceScoreApi {
  get: (entityId: string) => Promise<unknown>;
  getKycRequirements: (entityType?: string, entityId?: string) => Promise<unknown[]>;
  getBatch: (entityIds: string[]) => Promise<unknown[]>;
}
export declare const ComplianceScore: ComplianceScoreApi;
