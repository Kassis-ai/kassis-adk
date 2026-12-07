/**
 * Shared primitives addon screens render. Props only; the host serves the components.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type DivProps = ComponentPropsWithoutRef<'div'>;
type ButtonElProps = ComponentPropsWithoutRef<'button'>;
type InputElProps = ComponentPropsWithoutRef<'input'>;
type LabelElProps = ComponentPropsWithoutRef<'label'>;
type TextareaElProps = ComponentPropsWithoutRef<'textarea'>;
type TableElProps = ComponentPropsWithoutRef<'table'>;
type RowElProps = ComponentPropsWithoutRef<'tr'>;
type CellElProps = ComponentPropsWithoutRef<'td'>;
type HeadElProps = ComponentPropsWithoutRef<'th'>;
type SectionElProps = ComponentPropsWithoutRef<'thead'>;
type BodyElProps = ComponentPropsWithoutRef<'tbody'>;
type ImgElProps = ComponentPropsWithoutRef<'img'>;
type SpanElProps = ComponentPropsWithoutRef<'span'>;

interface Openable {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

interface Valued {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children?: ReactNode;
}

export interface AlertProps extends DivProps {
  variant?: 'default' | 'destructive' | (string & {});
}
export interface AlertTitleProps extends DivProps { children?: ReactNode }
export interface AlertDescriptionProps extends DivProps { children?: ReactNode }

export interface AlertDialogProps extends Openable { children?: ReactNode }
export interface AlertDialogTriggerProps extends ButtonElProps { asChild?: boolean }
export interface AlertDialogContentProps extends DivProps { children?: ReactNode }
export interface AlertDialogHeaderProps extends DivProps { children?: ReactNode }
export interface AlertDialogFooterProps extends DivProps { children?: ReactNode }
export interface AlertDialogTitleProps extends DivProps { children?: ReactNode }
export interface AlertDialogDescriptionProps extends DivProps { children?: ReactNode }
export interface AlertDialogActionProps extends ButtonElProps { children?: ReactNode }
export interface AlertDialogCancelProps extends ButtonElProps { children?: ReactNode }

export interface AvatarProps extends DivProps { children?: ReactNode }
export interface AvatarImageProps extends ImgElProps { className?: string }
export interface AvatarFallbackProps extends DivProps { children?: ReactNode }

export interface BadgeProps extends DivProps {
  variant?: 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'info' | 'outline' | (string & {});
}

export interface ButtonProps extends ButtonElProps {
  asChild?: boolean;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | (string & {});
  size?: 'default' | 'sm' | 'lg' | 'icon' | (string & {});
}

export interface CardProps extends DivProps { variant?: string }
export interface CardHeaderProps extends DivProps { accent?: boolean; accentClass?: string }
export interface CardTitleProps extends DivProps { children?: ReactNode }
export interface CardDescriptionProps extends DivProps { children?: ReactNode }
export interface CardContentProps extends DivProps { children?: ReactNode }

export interface CheckboxProps {
  checked?: boolean | 'indeterminate';
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean | 'indeterminate') => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  indeterminate?: boolean;
  children?: ReactNode;
  'aria-label'?: string;
}

export interface CollapsibleProps extends Openable { disabled?: boolean }
export interface CollapsibleTriggerProps extends ButtonElProps { asChild?: boolean }
export interface CollapsibleContentProps extends DivProps { children?: ReactNode }

export interface CommandProps extends DivProps { shouldFilter?: boolean; label?: string }
export interface CommandInputProps extends InputElProps { className?: string }
export interface CommandListProps extends DivProps { children?: ReactNode }
export interface CommandEmptyProps extends DivProps { children?: ReactNode }
export interface CommandGroupProps extends DivProps { heading?: ReactNode }
export interface CommandItemProps {
  value?: string;
  disabled?: boolean;
  onSelect?: (value: string) => void;
  className?: string;
  children?: ReactNode;
}

export interface DialogProps extends Openable { modal?: boolean }
export interface DialogTriggerProps extends ButtonElProps { asChild?: boolean }
export interface DialogContentProps extends DivProps {
  stacked?: boolean;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
}
export interface DialogHeaderProps extends DivProps { children?: ReactNode }
export interface DialogFooterProps extends DivProps { children?: ReactNode }
export interface DialogTitleProps extends DivProps { children?: ReactNode }
export interface DialogDescriptionProps extends DivProps { children?: ReactNode }

export interface DropdownMenuProps extends Openable { modal?: boolean }
export interface DropdownMenuTriggerProps extends ButtonElProps { asChild?: boolean }
export interface DropdownMenuContentProps extends DivProps {
  sideOffset?: number;
  align?: 'start' | 'center' | 'end';
}
export interface DropdownMenuItemProps {
  disabled?: boolean;
  inset?: boolean;
  onSelect?: (event: Event) => void;
  className?: string;
  children?: ReactNode;
}
export interface DropdownMenuCheckboxItemProps extends DivProps {
  checked?: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}
export interface DropdownMenuSeparatorProps extends DivProps { className?: string }

export interface HoverCardProps extends Openable { openDelay?: number; closeDelay?: number }
export interface HoverCardTriggerProps extends ButtonElProps { asChild?: boolean }
export interface HoverCardContentProps extends DivProps {
  sideOffset?: number;
  align?: 'start' | 'center' | 'end';
}

export interface InputProps extends InputElProps { className?: string }
export interface LabelProps extends LabelElProps { className?: string }
export interface TextareaProps extends TextareaElProps { className?: string }

export interface PopoverProps extends Openable { modal?: boolean }
export interface PopoverTriggerProps extends ButtonElProps { asChild?: boolean }
export interface PopoverContentProps extends DivProps {
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

export interface ProgressProps {
  value?: number | null;
  max?: number;
  className?: string;
  indicatorClassName?: string;
  children?: ReactNode;
}

export interface RadioGroupProps extends Valued {
  disabled?: boolean;
  name?: string;
  required?: boolean;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}
export interface RadioGroupItemProps {
  value: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  children?: ReactNode;
}

export interface ScrollAreaProps extends DivProps { children?: ReactNode }
export interface ScrollBarProps extends DivProps { orientation?: 'vertical' | 'horizontal' }

export interface SelectProps extends Valued {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  name?: string;
  required?: boolean;
}
export interface SelectTriggerProps extends ButtonElProps { className?: string }
export interface SelectValueProps extends SpanElProps { placeholder?: string }
export interface SelectContentProps extends DivProps { position?: 'item-aligned' | 'popper' }
export interface SelectItemProps extends DivProps { value: string; disabled?: boolean }

export interface SeparatorProps extends DivProps {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
}
export interface SkeletonProps extends DivProps { children?: ReactNode }
export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  children?: ReactNode;
}

export interface TableProps extends TableElProps { containerClassName?: string }
export interface TableHeaderProps extends SectionElProps { children?: ReactNode }
export interface TableBodyProps extends BodyElProps { children?: ReactNode }
export interface TableRowProps extends RowElProps { children?: ReactNode }
export interface TableHeadProps extends HeadElProps { children?: ReactNode }
export interface TableCellProps extends CellElProps { children?: ReactNode }

export interface TabsProps extends Valued {
  orientation?: 'horizontal' | 'vertical';
  activationMode?: 'automatic' | 'manual';
  className?: string;
}
export interface TabsListProps extends DivProps { children?: ReactNode }
export interface TabsTriggerProps extends ButtonElProps { value: string }
export interface TabsContentProps extends DivProps { value: string }

export interface TooltipProviderProps {
  delayDuration?: number;
  skipDelayDuration?: number;
  disableHoverableContent?: boolean;
  children?: ReactNode;
}
export interface TooltipProps extends Openable { delayDuration?: number }
export interface TooltipTriggerProps extends ButtonElProps { asChild?: boolean }
export interface TooltipContentProps extends DivProps {
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  align?: 'start' | 'center' | 'end';
}
