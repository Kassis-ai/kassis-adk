/**
 * Questionnaire client the control room calls.
 */

export interface QuestionnaireDomain {
  domain: string;
  label: string;
  subjectTypes: string[];
}

export interface QuestionnaireTag {
  id: string;
  domain: string;
  label: string;
  is_active: boolean;
}

export interface QuestionnaireTemplate {
  id: string;
  domain: string;
  name: string;
  description: string | null;
  kind: string | null;
  version: number;
  is_published: boolean;
  is_active: boolean;
  requires_completion_approval: boolean;
  section_count: number;
  question_count: number;
  rule_count: number;
  has_risk_score: boolean;
}

export interface QuestionnaireSection {
  id: string;
  template_id: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface QuestionnaireQuestion {
  id: string;
  library_id: string;
  template_id: string | null;
  domain: string;
  version: number;
  question_type: string;
  text: string;
  description: string | null;
  required: boolean;
  reconfirm_on_review: boolean;
  score: number | null;
  tag_ids: string[];
  options: unknown[];
  links: unknown[];
  extensions: unknown;
  sort_order: number;
  is_library: boolean;
  section_id: string | null;
}

export interface QuestionnaireAnswer {
  id: string;
  question_id: string;
  question_version: number;
  value: string | number | boolean | null;
  selected_option_ids: string[];
  score: number | null;
  tags: unknown[];
  commit_state: 'draft' | 'committed';
  carried_from_response_id: string | null;
  value_source?: 'party' | 'respondent' | 'carried' | null;
  evidence_note?: string | null;
  evidence_document_id?: string | null;
}

export interface QuestionnaireSubject {
  subject_type: string;
  subject_id: string;
}

export interface QuestionnaireResponse {
  id: string;
  domain: string;
  subject_type: string;
  subject_id: string;
  questionnaire_id: string | null;
  status: 'draft' | 'in_progress' | 'pending_approval' | 'completed' | 'superseded';
  running_score: number;
  completed_by: string | null;
  completed_at: string | null;
  document_id: string | null;
  assignee_email?: string | null;
  due_at?: string | null;
  template_version_ids: string[];
  answers: QuestionnaireAnswer[];
  questions: QuestionnaireQuestion[];
  sections: QuestionnaireSection[];
  visible_question_ids: string[];
  next_review_at: string | null;
}

export interface QuestionnaireDeleted {
  id: string;
  deleted: boolean;
}

export interface QuestionnaireTemplateDraft {
  domain: string;
  name: string;
  description?: string | null;
  kind?: string | null;
}

export interface QuestionnaireTemplatePatch {
  name?: string;
  description?: string | null;
  kind?: string | null;
  is_published?: boolean;
  is_active?: boolean;
  requires_completion_approval?: boolean;
}

export interface QuestionnaireAnswerDraft {
  value?: string | number | boolean | null;
  selected_option_ids?: string[];
  commit_state: 'draft' | 'committed';
  evidence_note?: string | null;
  evidence_document_id?: string | null;
}

export interface QuestionnaireExplain {
  visibility: Array<{
    question_id: string;
    visible: boolean;
    code: string;
    source_question_id: string | null;
  }>;
  adapter: Array<{ code: string; detail: string | null }>;
}

export interface QuestionnaireAnalytics {
  responses_by_status: Array<{ status: string; count: number }>;
  committed_by_question: Array<{ question_id: string; bucket: string; count: number }>;
  drop_off: Array<{ question_id: string; committed: number; responses: number }>;
}

export interface QuestionnaireCampaignInput {
  template_id: string;
  name: string;
  assignee_email?: string | null;
  due_at?: string | null;
  subjects: QuestionnaireSubject[];
}

export interface QuestionnaireCampaignResult {
  id: string;
  subjects: Array<{ subject_id: string; outcome: string; message: string | null }>;
}

export interface QuestionnaireApi {
  listDomains(): Promise<QuestionnaireDomain[]>;
  listTags(domain: string): Promise<QuestionnaireTag[]>;
  createTag(domain: string, label: string): Promise<QuestionnaireTag>;
  updateTag(id: string, patch: { label?: string; is_active?: boolean }): Promise<QuestionnaireTag>;
  listTemplates(domain: string): Promise<QuestionnaireTemplate[]>;
  createTemplate(input: QuestionnaireTemplateDraft): Promise<QuestionnaireTemplate>;
  updateTemplate(id: string, patch: QuestionnaireTemplatePatch): Promise<QuestionnaireTemplate>;
  deleteTemplate(id: string): Promise<QuestionnaireDeleted>;
  getTemplate(id: string): Promise<QuestionnaireTemplate>;
  listSections(templateId: string): Promise<QuestionnaireSection[]>;
  createSection(
    templateId: string,
    input: { name: string; description?: string | null }
  ): Promise<QuestionnaireSection>;
  updateSection(
    id: string,
    patch: { name?: string; description?: string | null }
  ): Promise<QuestionnaireSection>;
  deleteSection(id: string): Promise<QuestionnaireDeleted>;
  listLibraryQuestions(domain: string): Promise<QuestionnaireQuestion[]>;
  listPackQuestions(domain: string, templateId: string): Promise<QuestionnaireQuestion[]>;
  createQuestion(input: Record<string, unknown>): Promise<QuestionnaireQuestion>;
  updateQuestion(id: string, input: Record<string, unknown>): Promise<QuestionnaireQuestion>;
  deleteQuestion(id: string): Promise<QuestionnaireDeleted>;
  reorderQuestions(orderedIds: string[]): Promise<QuestionnaireQuestion[]>;
  addLibraryQuestionToPack(
    templateId: string,
    libraryQuestionId: string,
    sectionId?: string | null
  ): Promise<QuestionnaireQuestion>;
  getOpenResponse(
    domain: string,
    subject: QuestionnaireSubject,
    questionnaireId?: string | null
  ): Promise<QuestionnaireResponse | null>;
  openResponse(
    domain: string,
    subject: QuestionnaireSubject,
    questionnaireId?: string | null,
    options?: { startReview?: boolean }
  ): Promise<QuestionnaireResponse>;
  getResponse(id: string): Promise<QuestionnaireResponse>;
  saveAnswer(
    responseId: string,
    questionId: string,
    input: QuestionnaireAnswerDraft
  ): Promise<QuestionnaireResponse>;
  completeResponse(responseId: string): Promise<QuestionnaireResponse>;
  reopenResponse(responseId: string, reason: string): Promise<QuestionnaireResponse>;
  approveResponse(responseId: string): Promise<QuestionnaireResponse>;
  generateEvidence(responseId: string): Promise<QuestionnaireResponse>;
  explainResponse(responseId: string): Promise<QuestionnaireExplain>;
  listPartyFields(domain: string): Promise<Array<{ id: string; label: string }>>;
  templateAnalytics(templateId: string): Promise<QuestionnaireAnalytics>;
  createCampaign(input: QuestionnaireCampaignInput): Promise<QuestionnaireCampaignResult>;
  attachDocument(responseId: string, documentId: string): Promise<QuestionnaireResponse>;
}
