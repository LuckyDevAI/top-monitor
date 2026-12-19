import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { OMNI_THEMES, type OmniTheme } from "@/lib/omni-header";

export function OmniThemePicker({ value, onChange, label }: {
 value: OmniTheme;
 onChange: (value: OmniTheme) => void;
 label: string;
}) {
 return <Select.Root value={value} onValueChange={onChange}>
  <Select.Trigger aria-label={label} data-theme-preview={value} className="omni-action omni-theme-option omni-theme-select-trigger flex min-h-11 w-full items-center gap-2">
   <span className="omni-theme-swatch" aria-hidden="true" />
   <Select.Value className="flex-1" /><Select.Icon className="ms-auto"><ChevronDown className="size-4" /></Select.Icon>
  </Select.Trigger>
  <Select.Portal><Select.Content position="popper" sideOffset={4} collisionPadding={12} className="z-[70] max-h-[min(360px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
   <Select.ScrollUpButton className="flex justify-center py-1"><ChevronUp className="size-4" /></Select.ScrollUpButton>
   <Select.Viewport className="p-1">{OMNI_THEMES.map(([id, name]) => <Select.Item key={id} value={id} textValue={name} data-theme-preview={id} className="omni-action omni-theme-option omni-theme-select-item flex cursor-pointer items-center outline-hidden">
    <span className="omni-theme-swatch" aria-hidden="true" /><Select.ItemText>{name}</Select.ItemText>
    <Select.ItemIndicator className="ms-auto"><Check className="size-4" /></Select.ItemIndicator>
   </Select.Item>)}</Select.Viewport>
   <Select.ScrollDownButton className="flex justify-center py-1"><ChevronDown className="size-4" /></Select.ScrollDownButton>
  </Select.Content></Select.Portal>
 </Select.Root>;
}
