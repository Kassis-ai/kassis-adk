/**
 * Playbook step card. The checklist component is not part of this contract.
 */
import type { Dispatch, SetStateAction } from 'react';

export interface EvidenceRef {
  type: string;
  id: string | number;
  label: string;
}

export interface PlaybookChecklistItem {
  id?: string;
  label?: string;
  text?: string;
  checked?: boolean;
  note?: string;
}

export interface PlaybookStep {
  step_id: string;
  title?: string;
  description?: string;
  status?: string;
  category?: string;
  priority?: string;
  completed_at?: string | null;
  notes?: string;
  analyst_notes?: string;
  checklist_state?: { items?: PlaybookChecklistItem[]; percentage?: number };
  completion_criteria?: string[];
  linked_party_group_id?: string | null;
  [key: string]: unknown;
}

export interface CaseDocumentRef {
  id: number | string;
  document_type?: string;
  status?: string;
}

export type StepFlagState = Record<string, boolean>;
export type StepTextState = Record<string, string>;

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

export interface PlaybookStepCardInput {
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

export interface BuildPlaybookStepCardProps {
  (input: PlaybookStepCardInput): PlaybookStepCardProps;
}
