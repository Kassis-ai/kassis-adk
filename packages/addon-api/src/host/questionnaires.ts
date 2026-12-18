import type { HostComponent } from './component.js';

export interface QuestionnaireDomain {
  domain: string;
  label: string;
  subjectTypes: string[];
}

export interface QuestionnaireTag {
  id: string;
  label: string;
  is_active?: boolean;
}

export interface QuestionnaireTemplate {
  id: string;
  domain?: string;
  name?: string;
}

export interface QuestionnaireSection {
  id: string;
  name?: string;
}

export interface QuestionnaireQuestion {
  id: string;
}

export interface QuestionnaireSubject {
  subject_type: string;
  subject_id: string;
}

export interface QuestionnaireResponse {
  id: string;
  status?: string;
}

export interface QuestionnaireApi {
  listDomains(): Promise<QuestionnaireDomain[]>;
  listTags(domain: string): Promise<QuestionnaireTag[]>;
  createTag(domain: string, label: string): Promise<QuestionnaireTag>;
  updateTag(id: string, patch: { label?: string; is_active?: boolean }): Promise<QuestionnaireTag>;
  listTemplates(domain: string): Promise<QuestionnaireTemplate[]>;
  createTemplate(input: {
    domain: string;
    name: string;
    description?: string | null;
    kind?: string | null;
  }): Promise<QuestionnaireTemplate>;
  updateTemplate(
    id: string,
    patch: {
      name?: string;
      description?: string | null;
      kind?: string | null;
      is_published?: boolean;
      is_active?: boolean;
      requires_completion_approval?: boolean;
    }
  ): Promise<QuestionnaireTemplate>;
  deleteTemplate(id: string): Promise<{ id: string; deleted: boolean }>;
  getTemplate(id: string): Promise<QuestionnaireTemplate>;
  listSections(templateId: string): Promise<QuestionnaireSection[]>;
  createSection(
    templateId: string,
    input: { name: string; description?: string | null }
  ): Promise<QuestionnaireSection>;
  updateSection(id: string, patch: { name?: string; description?: string | null }): Promise<QuestionnaireSection>;
  deleteSection(id: string): Promise<{ id: string; deleted: boolean }>;
  listLibraryQuestions(domain: string): Promise<QuestionnaireQuestion[]>;
  listPackQuestions(domain: string, templateId: string): Promise<QuestionnaireQuestion[]>;
  createQuestion(input: Record<string, unknown>): Promise<QuestionnaireQuestion>;
  updateQuestion(id: string, input: Record<string, unknown>): Promise<QuestionnaireQuestion>;
  deleteQuestion(id: string): Promise<{ id: string; deleted: boolean }>;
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
    input: {
      value?: string | number | boolean | null;
      selected_option_ids?: string[];
      commit_state: 'draft' | 'committed';
      evidence_note?: string | null;
      evidence_document_id?: string | null;
    }
  ): Promise<QuestionnaireResponse>;
  completeResponse(responseId: string): Promise<QuestionnaireResponse>;
  reopenResponse(responseId: string, reason: string): Promise<QuestionnaireResponse>;
  approveResponse(responseId: string): Promise<QuestionnaireResponse>;
  generateEvidence(responseId: string): Promise<QuestionnaireResponse>;
  explainResponse(responseId: string): Promise<{
    visibility: Array<{
      question_id: string;
      visible: boolean;
      code: string;
      source_question_id: string | null;
    }>;
    adapter: Array<{ code: string; detail: string | null }>;
  }>;
  listPartyFields(domain: string): Promise<Array<{ id: string; label: string }>>;
  templateAnalytics(templateId: string): Promise<{
    responses_by_status: Array<{ status: string; count: number }>;
    committed_by_question: Array<{ question_id: string; bucket: string; count: number }>;
    drop_off: Array<{ question_id: string; committed: number; responses: number }>;
  }>;
  createCampaign(input: {
    template_id: string;
    name: string;
    assignee_email?: string | null;
    due_at?: string | null;
    subjects: Array<{ subject_type: string; subject_id: string }>;
  }): Promise<{
    id: string;
    subjects: Array<{ subject_id: string; outcome: string; message: string | null }>;
  }>;
  attachDocument(responseId: string, documentId: string): Promise<QuestionnaireResponse>;
}

export declare const questionnaireApi: QuestionnaireApi;

export interface QuestionsRunnerProps {
  domain: string;
  subject: QuestionnaireSubject;
  questionnaireId?: string;
  onStatusChange?: (status: string) => void;
  wizard?: boolean;
  skipEvidence?: boolean;
  sections?: QuestionnaireSection[];
  title?: string;
  description?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  subjectLabel?: string;
}
/** Kassis plan K9: renders and saves a questionnaire for one subject. */
export declare const QuestionsRunner: HostComponent<QuestionsRunnerProps>;
