import type { Dispatch, ReactNode, SetStateAction } from 'react';

export type StepStatus = 'pending' | 'in_progress' | 'completed' | string;

export type PlaybookStepOrigin = 'template' | 'kb' | 'ai';

export interface EvidenceRef {
  type: string;
  id: string | number;
  label: string;
}

export interface ChecklistItem {
  id?: string;
  label?: string;
  text?: string;
  checked?: boolean;
  note?: string;
  evidence_refs?: Array<string | { id?: string | number; label?: string }>;
  auto_detected?: boolean;
  auto_detect_rule?: string;
}

export interface PlaybookStepSource {
  ref: string;
  title: string;
}

export interface PlaybookStep {
  step_id: string;
  title?: string;
  description?: string;
  status?: StepStatus;
  category?: string;
  priority?: string;
  urgency?: string;
  completed_at?: string | null;
  completed_by?: string | null;
  notes?: string;
  analyst_notes?: string;
  checklist_state?: { items?: ChecklistItem[]; percentage?: number };
  completion_criteria?: string[];
  linked_party_group_id?: string | null;
  estimated_duration?: string;
  required_resources?: string[];
  ai_rationale?: string;
  origin?: PlaybookStepOrigin;
  sources?: PlaybookStepSource[];
  [key: string]: unknown;
}

export type StepFlagState = Record<string, boolean>;

export type StepTextState = Record<string, string>;

export interface CaseDocumentRef {
  id?: string | number;
  name?: string;
}

export interface PlaybookStepCardState {
  step: PlaybookStep;
  index: number;
  copiedStepId?: string | null;
  currentUserId?: string | number;
  notesOpen?: StepFlagState;
  notesDraft?: StepTextState;
  notesSaving?: StepFlagState;
  completeOpen?: StepFlagState;
  completeNote?: StepTextState;
  caseId?: string | number;
  caseDocuments?: CaseDocumentRef[];
  simplifiedActions?: boolean;
  variant?: 'full' | 'checklist';
  readOnly?: boolean;
}

export interface PlaybookStepCardActions {
  setNotesOpen?: Dispatch<SetStateAction<StepFlagState>>;
  setNotesDraft?: Dispatch<SetStateAction<StepTextState>>;
  setCompleteOpen?: Dispatch<SetStateAction<StepFlagState>>;
  setCompleteNote?: Dispatch<SetStateAction<StepTextState>>;
  onCreateGroup?: (step: PlaybookStep) => void;
  onCopyNames?: (step: PlaybookStep) => void;
  onViewGroup?: (groupId: string) => void;
  onToggleChecklistItem?: (stepId: string, itemId: string, checked: boolean) => void;
  onAttachEvidence?: (stepId: string, itemId: string, evidenceRef: EvidenceRef) => void;
  onDetachEvidence?: (stepId: string, itemId: string, evidenceRef: EvidenceRef) => void;
  onSaveNote?: (stepId: string) => void;
  onStartStep?: (stepId: string) => void;
  onCompleteStep?: (stepId: string) => void | Promise<void>;
}

export interface PlaybookStepCardProps {
  state: PlaybookStepCardState;
  actions: PlaybookStepCardActions;
}

export declare function PlaybookStepCard(input: PlaybookStepCardProps): ReactNode;

export interface BuildPlaybookStepCardPropsInput {
  step: PlaybookStep;
  index: number;
  copiedStepId: string | null;
  currentUserId?: string | number;
  notesOpen: StepFlagState;
  notesDraft: StepTextState;
  notesSaving: StepFlagState;
  completeOpen: StepFlagState;
  completeNote: StepTextState;
  caseDocuments?: CaseDocumentRef[];
  simplifiedActions: boolean;
  setNotesOpen: Dispatch<SetStateAction<StepFlagState>>;
  setNotesDraft: Dispatch<SetStateAction<StepTextState>>;
  setCompleteOpen: Dispatch<SetStateAction<StepFlagState>>;
  setCompleteNote: Dispatch<SetStateAction<StepTextState>>;
  onCreateGroup: (step: PlaybookStep) => void;
  onCopyNames: (step: PlaybookStep) => void;
  onViewGroup: (groupId: string) => void;
  onToggleChecklistItem: (stepId: string, itemId: string, checked: boolean) => void;
  onAttachEvidence: (stepId: string, itemId: string, evidenceRef: EvidenceRef) => void;
  onDetachEvidence: (stepId: string, itemId: string, evidenceRef: EvidenceRef) => void;
  onSaveNote: (stepId: string) => void;
  onStartStep: (stepId: string) => void;
  onCompleteStep: (stepId: string) => void;
  caseId?: string | number;
  variant?: 'full' | 'checklist';
  readOnly?: boolean;
}

export type BuildPlaybookStepCardProps = (
  input: BuildPlaybookStepCardPropsInput
) => PlaybookStepCardProps;

export declare const buildPlaybookStepCardProps: BuildPlaybookStepCardProps;
