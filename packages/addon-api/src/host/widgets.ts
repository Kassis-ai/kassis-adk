import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

import type { HostComponent } from './component.js';

export type PolicyCalloutLevel = 'readback' | 'gap' | 'contradiction';

export interface CheckCardProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  requiredLabel: string;
  notRequiredLabel: string;
  disabled?: boolean;
}

export declare function CheckCard(input: CheckCardProps): ReactNode;

export interface PolicyCalloutProps {
  level: PolicyCalloutLevel;
  title: string;
  body: string;
  actions?: ReadonlyArray<{ id: string; label: string; onClick: () => void }>;
}

export declare function PolicyCallout(input: PolicyCalloutProps): ReactNode;

export interface PolicySectionProps {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}

export declare function PolicySection(input: PolicySectionProps): ReactNode;

export interface RadioCardOption<T extends string = string> {
  value: T;
  label: string;
  description: string;
}

export interface RadioCardsProps<T extends string = string> {
  name: string;
  value: T;
  options: readonly RadioCardOption<T>[];
  onChange: (next: T) => void;
}

export declare function RadioCards<T extends string>(input: RadioCardsProps<T>): ReactNode;

export interface RadioPillOption<T extends string = string> {
  value: T;
  label: string;
}

export interface RadioPillsProps<T extends string = string> {
  name: string;
  value: T;
  options: readonly RadioPillOption<T>[];
  onChange: (next: T) => void;
  labelledBy?: string;
}

export declare function RadioPills<T extends string>(input: RadioPillsProps<T>): ReactNode;

export interface SearchClearButtonProps {
  visible: boolean;
  onClear: () => void;
  ariaLabel?: string;
  className?: string;
}

export declare const SearchClearButton: (input: SearchClearButtonProps) => ReactNode | null;

export interface SearchInputProps {
  value?: string;
  defaultValue?: string;
  onChange?: (event: unknown) => void;
  placeholder?: string;
  className?: string;
  containerClassName?: string;
  showIcon?: boolean;
  iconClassName?: string;
  clearAriaLabel?: string;
  disabled?: boolean;
  'aria-label'?: string;
}

export declare const SearchInput: HostComponent<SearchInputProps>;

export type StatePillKind = 'default' | 'changed' | 'attention' | 'strictest';

export interface SettingRowProps {
  name: string;
  description: string;
  htmlFor?: string;
  control: ReactNode;
  consequence?: { key: string; values?: Record<string, string | number> };
  translate?: (key: string, values?: Record<string, string | number>) => string;
  pill?: { kind: StatePillKind; label: string };
}

export declare function SettingRow(input: SettingRowProps): ReactNode;

export interface StatePillProps {
  kind: StatePillKind;
  label: string;
}

export declare function StatePill(input: StatePillProps): ReactNode;

/** A text field for properties panels: it keeps typing local and calls `onCommit` after a pause or on blur. */
export type BufferedInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value?: string;
  onCommit: (value: string) => void;
  /** Milliseconds to wait after the last keystroke. */
  debounceTime?: number;
};

export declare const BufferedInput: HostComponent<BufferedInputProps>;

export type BufferedTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'onChange'
> & {
  value?: string;
  onCommit: (value: string) => void;
  debounceTime?: number;
};

export declare const BufferedTextarea: HostComponent<BufferedTextareaProps>;
