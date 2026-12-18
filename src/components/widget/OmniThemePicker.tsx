import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { OMNI_THEMES, type OmniTheme } from "@/lib/omni-header";

export function OmniThemePicker({ value, onChange, label }: {
 value: OmniTheme;
 onChange: (value: OmniTheme) => void;
 label: string;
}) {
 const currentName = OMNI_THEMES.find(([id]) => id === value)?.[1] ?? value;
 return <Select.Root value={value} onValueChange={(next) => onChange(next as OmniTheme)}>
  <Select.Trigger aria-label={label} data-theme-preview={value} className="omni-theme-option omni-theme-select-trigger flex w-full items-center justify-between focus-visible:outline-2 focus-visible:outline-ring">
   <Select.Value className="min-w-0 flex-1"><span className="flex min-w-0 items-center gap-2"><span className="omni-theme-swatch" aria-hidden="true" /><span className="truncate">{currentName}</span></span></Select.Value>
   <Select.Icon className="flex shrink-0 items-center"><ChevronDown className="size-4 shrink-0" /></Select.Icon>
  </Select.Trigger>
  <Select.Portal>
   <Select.Content position="popper" sideOffset={4} collisionPadding={12} className="z-[70] max-h-[min(360px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
    <Select.ScrollUpButton className="flex justify-center py-1"><ChevronUp className="size-4" /></Select.ScrollUpButton>
    <Select.Viewport className="p-1">
     {OMNI_THEMES.map(([id, name]) => <Select.Item key={id} value={id} textValue={name} data-theme-preview={id} className="omni-theme-option omni-theme-select-item flex cursor-pointer items-center outline-hidden">
      <span className="omni-theme-swatch" aria-hidden="true" /><Select.ItemText className="min-w-0 flex-1"><span className="min-w-0">{name}</span></Select.ItemText>
      <Select.ItemIndicator className="omni-theme-check"><Check className="size-4" /></Select.ItemIndicator>
     </Select.Item>)}
    </Select.Viewport>
    <Select.ScrollDownButton className="flex justify-center py-1"><ChevronDown className="size-4" /></Select.ScrollDownButton>
   </Select.Content>
  </Select.Portal>
 </Select.Root>;
}
