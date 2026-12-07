/**
 * Policy, search, and state widgets from the host UI kit.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type PolicyCalloutLevel = 'readback' | 'gap' | 'contradiction';

export interface PolicyCalloutAction {
  id: string;
  label: string;
  onClick: () => void;
}

export interface PolicyCalloutProps {
  level: PolicyCalloutLevel;
  title: string;
  body: string;
  actions?: PolicyCalloutAction[];
}

export interface PolicySectionProps {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}

export type StatePillKind = 'default' | 'changed' | 'attention' | 'strictest';

export interface StatePillProps {
  kind: StatePillKind;
  label: string;
}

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

export interface RadioCardOption<T extends string = string> {
  value: T;
  label: string;
  description: string;
}

export interface RadioCardsProps<T extends string = string> {
  name: string;
  value: T;
  options: Array<RadioCardOption<T>>;
  onChange: (next: T) => void;
}

export interface RadioPillOption<T extends string = string> {
  value: T;
  label: string;
}

export interface RadioPillsProps<T extends string = string> {
  name: string;
  value: T;
  options: Array<RadioPillOption<T>>;
  onChange: (next: T) => void;
  labelledBy?: string;
}

export interface ConsequencePhrase {
  key: string;
  values?: Record<string, string | number>;
}

export interface SettingRowProps {
  name: string;
  description: string;
  htmlFor?: string;
  control: ReactNode;
  consequence?: ConsequencePhrase;
  translate?: (key: string, values?: Record<string, string | number>) => string;
  pill?: { kind: StatePillKind; label: string };
}

export interface SearchInputProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  containerClassName?: string;
  showIcon?: boolean;
  iconClassName?: string;
  clearAriaLabel?: string;
}

export interface SearchClearButtonProps {
  visible: boolean;
  onClear: () => void;
  ariaLabel?: string;
  className?: string;
}
