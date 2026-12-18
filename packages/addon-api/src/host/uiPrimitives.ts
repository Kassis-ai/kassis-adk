import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  FunctionComponent,
  HTMLAttributes,
  ImgHTMLAttributes,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  TextareaHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

import type { HostComponent, HostOpenProps } from './component.js';
export type AlertProps = HTMLAttributes<HTMLDivElement> & { variant?: string };
export declare const Alert: HostComponent<AlertProps>;
export type AlertDescriptionProps = HTMLAttributes<HTMLDivElement>;
export declare const AlertDescription: HostComponent<AlertDescriptionProps>;
export type AlertDialogProps = HostOpenProps;
export declare const AlertDialog: FunctionComponent<AlertDialogProps>;
export type AlertDialogActionProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const AlertDialogAction: HostComponent<AlertDialogActionProps>;
export type AlertDialogCancelProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const AlertDialogCancel: HostComponent<AlertDialogCancelProps>;
export type AlertDialogContentProps = HTMLAttributes<HTMLDivElement>;
export declare const AlertDialogContent: HostComponent<AlertDialogContentProps>;
export type AlertDialogDescriptionProps = HTMLAttributes<HTMLParagraphElement>;
export declare const AlertDialogDescription: HostComponent<AlertDialogDescriptionProps>;
export type AlertDialogFooterProps = HTMLAttributes<HTMLDivElement>;
export declare const AlertDialogFooter: HostComponent<AlertDialogFooterProps>;
export type AlertDialogHeaderProps = HTMLAttributes<HTMLDivElement>;
export declare const AlertDialogHeader: HostComponent<AlertDialogHeaderProps>;
export type AlertDialogTitleProps = HTMLAttributes<HTMLHeadingElement>;
export declare const AlertDialogTitle: HostComponent<AlertDialogTitleProps>;
export type AlertDialogTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const AlertDialogTrigger: HostComponent<AlertDialogTriggerProps>;
export type AlertTitleProps = HTMLAttributes<HTMLDivElement>;
export declare const AlertTitle: HostComponent<AlertTitleProps>;
export type AvatarProps = HTMLAttributes<HTMLSpanElement>;
export declare const Avatar: HostComponent<AvatarProps>;
export type AvatarFallbackProps = HTMLAttributes<HTMLSpanElement>;
export declare const AvatarFallback: HostComponent<AvatarFallbackProps>;
export type AvatarImageProps = ImgHTMLAttributes<HTMLImageElement>;
export declare const AvatarImage: HostComponent<AvatarImageProps>;
export type BadgeProps = HTMLAttributes<HTMLDivElement> & { variant?: string };
export declare const Badge: HostComponent<BadgeProps>;
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  { asChild?: boolean; variant?: string; size?: string };
export declare const Button: HostComponent<ButtonProps>;
export type CardProps = HTMLAttributes<HTMLDivElement> & { variant?: string };
export declare const Card: HostComponent<CardProps>;
export type CardContentProps = HTMLAttributes<HTMLDivElement>;
export declare const CardContent: HostComponent<CardContentProps>;
export type CardDescriptionProps = HTMLAttributes<HTMLDivElement>;
export declare const CardDescription: HostComponent<CardDescriptionProps>;
export type CardHeaderProps = HTMLAttributes<HTMLDivElement> & { accent?: boolean; accentClass?: string };
export declare const CardHeader: HostComponent<CardHeaderProps>;
export type CardTitleProps = HTMLAttributes<HTMLDivElement>;
export declare const CardTitle: HostComponent<CardTitleProps>;
export type CheckboxProps = ButtonHTMLAttributes<HTMLButtonElement> &
  { checked?: boolean | 'indeterminate'; indeterminate?: boolean; onCheckedChange?: (value: boolean | 'indeterminate') => void };
export declare const Checkbox: HostComponent<CheckboxProps>;
export type CollapsibleProps = HTMLAttributes<HTMLDivElement> &
  { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean };
export declare const Collapsible: HostComponent<CollapsibleProps>;
export type CollapsibleContentProps = HTMLAttributes<HTMLDivElement>;
export declare const CollapsibleContent: HostComponent<CollapsibleContentProps>;
export type CollapsibleTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const CollapsibleTrigger: HostComponent<CollapsibleTriggerProps>;
export type CommandProps = HTMLAttributes<HTMLDivElement> & { label?: string };
export declare const Command: HostComponent<CommandProps>;
export type CommandEmptyProps = HTMLAttributes<HTMLDivElement>;
export declare const CommandEmpty: HostComponent<CommandEmptyProps>;
export type CommandGroupProps = HTMLAttributes<HTMLDivElement> & { heading?: string };
export declare const CommandGroup: HostComponent<CommandGroupProps>;
export type CommandInputProps = InputHTMLAttributes<HTMLInputElement>;
export declare const CommandInput: HostComponent<CommandInputProps>;
export type CommandItemProps = HTMLAttributes<HTMLDivElement> &
  { disabled?: boolean; onSelect?: (value: string) => void };
export declare const CommandItem: HostComponent<CommandItemProps>;
export type CommandListProps = HTMLAttributes<HTMLDivElement>;
export declare const CommandList: HostComponent<CommandListProps>;
export type DialogProps = HostOpenProps;
export declare const Dialog: FunctionComponent<DialogProps>;
export type DialogContentProps = HTMLAttributes<HTMLDivElement>;
export declare const DialogContent: HostComponent<DialogContentProps>;
export type DialogDescriptionProps = HTMLAttributes<HTMLParagraphElement>;
export declare const DialogDescription: HostComponent<DialogDescriptionProps>;
export type DialogFooterProps = HTMLAttributes<HTMLDivElement>;
export declare const DialogFooter: HostComponent<DialogFooterProps>;
export type DialogHeaderProps = HTMLAttributes<HTMLDivElement>;
export declare const DialogHeader: HostComponent<DialogHeaderProps>;
export type DialogTitleProps = HTMLAttributes<HTMLHeadingElement>;
export declare const DialogTitle: HostComponent<DialogTitleProps>;
export type DialogTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const DialogTrigger: HostComponent<DialogTriggerProps>;
export type DropdownMenuProps = HostOpenProps;
export declare const DropdownMenu: FunctionComponent<DropdownMenuProps>;
export type DropdownMenuCheckboxItemProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> &
  { onSelect?: (event: Event) => void } &
  { checked?: boolean; onCheckedChange?: (checked: boolean) => void };
export declare const DropdownMenuCheckboxItem: HostComponent<DropdownMenuCheckboxItemProps>;
export type DropdownMenuContentProps = HTMLAttributes<HTMLDivElement>;
export declare const DropdownMenuContent: HostComponent<DropdownMenuContentProps>;
export type DropdownMenuItemProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> &
  { onSelect?: (event: Event) => void } & { inset?: boolean; disabled?: boolean };
export declare const DropdownMenuItem: HostComponent<DropdownMenuItemProps>;
export type DropdownMenuSeparatorProps = HTMLAttributes<HTMLDivElement>;
export declare const DropdownMenuSeparator: HostComponent<DropdownMenuSeparatorProps>;
export type DropdownMenuTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const DropdownMenuTrigger: HostComponent<DropdownMenuTriggerProps>;
export type HoverCardProps = HostOpenProps;
export declare const HoverCard: FunctionComponent<HoverCardProps>;
export type HoverCardContentProps = HTMLAttributes<HTMLDivElement>;
export declare const HoverCardContent: HostComponent<HoverCardContentProps>;
export type HoverCardTriggerProps = AnchorHTMLAttributes<HTMLAnchorElement>;
export declare const HoverCardTrigger: HostComponent<HoverCardTriggerProps>;
export type InputProps = InputHTMLAttributes<HTMLInputElement>;
export declare const Input: HostComponent<InputProps>;
export type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;
export declare const Label: HostComponent<LabelProps>;
export type PopoverProps = HostOpenProps;
export declare const Popover: FunctionComponent<PopoverProps>;
export type PopoverContentProps = HTMLAttributes<HTMLDivElement>;
export declare const PopoverContent: HostComponent<PopoverContentProps>;
export type PopoverTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const PopoverTrigger: HostComponent<PopoverTriggerProps>;
export type ProgressProps = HTMLAttributes<HTMLDivElement> & { value?: number; indicatorClassName?: string };
export declare const Progress: HostComponent<ProgressProps>;
export type RadioGroupProps = HTMLAttributes<HTMLDivElement> &
  { value?: string; defaultValue?: string; onValueChange?: (value: string) => void };
export declare const RadioGroup: HostComponent<RadioGroupProps>;
export type RadioGroupItemProps = ButtonHTMLAttributes<HTMLButtonElement> & { value: string };
export declare const RadioGroupItem: HostComponent<RadioGroupItemProps>;
export type ScrollAreaProps = HTMLAttributes<HTMLDivElement>;
export declare const ScrollArea: HostComponent<ScrollAreaProps>;
export type ScrollBarProps = HTMLAttributes<HTMLDivElement> & { orientation?: 'vertical' | 'horizontal' };
export declare const ScrollBar: HostComponent<ScrollBarProps>;
export type SelectProps = HTMLAttributes<HTMLDivElement> &
  { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; open?: boolean; onOpenChange?: (open: boolean) => void };
export declare const Select: FunctionComponent<SelectProps>;
export type SelectContentProps = HTMLAttributes<HTMLDivElement>;
export declare const SelectContent: HostComponent<SelectContentProps>;
export type SelectItemProps = HTMLAttributes<HTMLDivElement> & { value: string; disabled?: boolean };
export declare const SelectItem: HostComponent<SelectItemProps>;
export type SelectTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const SelectTrigger: HostComponent<SelectTriggerProps>;
export type SelectValueProps = HTMLAttributes<HTMLSpanElement>;
export declare const SelectValue: HostComponent<SelectValueProps>;
export type SeparatorProps = HTMLAttributes<HTMLDivElement> & { orientation?: 'horizontal' | 'vertical' };
export declare const Separator: HostComponent<SeparatorProps>;
export type SliderProps = Omit<HTMLAttributes<HTMLSpanElement>, 'defaultValue' | 'dir'> & {
  value?: number[];
  defaultValue?: number[];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
};
/** One thumb per entry in `value`. */
export declare const Slider: HostComponent<SliderProps>;
export type SkeletonProps = HTMLAttributes<HTMLDivElement>;
export declare const Skeleton: HostComponent<SkeletonProps>;
export type SwitchProps = ButtonHTMLAttributes<HTMLButtonElement> &
  { checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (checked: boolean) => void };
export declare const Switch: HostComponent<SwitchProps>;
export type TableProps = TableHTMLAttributes<HTMLTableElement> & { containerClassName?: string };
export declare const Table: HostComponent<TableProps>;
export type TableBodyProps = HTMLAttributes<HTMLTableSectionElement>;
export declare const TableBody: HostComponent<TableBodyProps>;
export type TableCellProps = TdHTMLAttributes<HTMLTableCellElement>;
export declare const TableCell: HostComponent<TableCellProps>;
export type TableHeadProps = ThHTMLAttributes<HTMLTableCellElement>;
export declare const TableHead: HostComponent<TableHeadProps>;
export type TableHeaderProps = HTMLAttributes<HTMLTableSectionElement>;
export declare const TableHeader: HostComponent<TableHeaderProps>;
export type TableRowProps = HTMLAttributes<HTMLTableRowElement>;
export declare const TableRow: HostComponent<TableRowProps>;
export type TabsProps = HTMLAttributes<HTMLDivElement> &
  { value?: string; defaultValue?: string; onValueChange?: (value: string) => void };
export declare const Tabs: HostComponent<TabsProps>;
export type TabsContentProps = HTMLAttributes<HTMLDivElement> & { value: string };
export declare const TabsContent: HostComponent<TabsContentProps>;
export type TabsListProps = HTMLAttributes<HTMLDivElement>;
export declare const TabsList: HostComponent<TabsListProps>;
export type TabsTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & { value: string };
export declare const TabsTrigger: HostComponent<TabsTriggerProps>;
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;
export declare const Textarea: HostComponent<TextareaProps>;
export type TooltipProps = HTMLAttributes<HTMLDivElement> & { delayDuration?: number };
export declare const Tooltip: FunctionComponent<TooltipProps>;
export type TooltipContentProps = HTMLAttributes<HTMLDivElement>;
export declare const TooltipContent: HostComponent<TooltipContentProps>;
export type TooltipProviderProps = HTMLAttributes<HTMLDivElement> &
  { delayDuration?: number; skipDelayDuration?: number };
export declare const TooltipProvider: FunctionComponent<TooltipProviderProps>;
export type TooltipTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare const TooltipTrigger: HostComponent<TooltipTriggerProps>;
