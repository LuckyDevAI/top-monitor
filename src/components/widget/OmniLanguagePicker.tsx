import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import "flag-icons/css/flag-icons.min.css";

type LanguageEntry = readonly [string, string, string];

function Flag({ flag }: { flag: string }) {
 const country = Array.from(flag, character => String.fromCharCode((character.codePointAt(0) ?? 0) - 0x1f1e6 + 97)).join("");
 return <span aria-hidden="true" className={`fi fi-${country} shrink-0 rounded-sm border border-border`} style={{ width: 24, height: 18 }} />;
}

export function OmniLanguagePicker({ value, onChange, languages, systemLanguage, label, systemLabel }: {
 value: string; onChange: (value: string) => void; languages: readonly LanguageEntry[];
 systemLanguage: string; label: string; systemLabel: string;
}) {
 const current = languages.find(([code]) => code === value);
 const systemCode = systemLanguage.toLowerCase().split(/[-_]/)[0];
 return <Select.Root value={value} onValueChange={onChange}>
  <Select.Trigger aria-label={label} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-border bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-ring">
   <Select.Value><span className="flex items-center gap-2">{current && <Flag flag={current[2]} />}<span>{current?.[1] ?? value}</span></span></Select.Value>
   <Select.Icon><ChevronDown className="size-4" /></Select.Icon>
  </Select.Trigger>
  <Select.Portal>
   <Select.Content position="popper" sideOffset={4} collisionPadding={12} className="z-[60] max-h-[min(360px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
    <Select.ScrollUpButton className="flex justify-center py-1"><ChevronUp className="size-4" /></Select.ScrollUpButton>
    <Select.Viewport className="p-1">
     {languages.map(([code, name, flag]) => <Select.Item key={code} value={code} textValue={name} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm px-2 outline-hidden data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
      <Flag flag={flag} /><Select.ItemText>{name}{code === systemCode ? ` · ${systemLabel}` : ""}</Select.ItemText>
      <Select.ItemIndicator className="ms-auto"><Check className="size-4" /></Select.ItemIndicator>
     </Select.Item>)}
    </Select.Viewport>
    <Select.ScrollDownButton className="flex justify-center py-1"><ChevronDown className="size-4" /></Select.ScrollDownButton>
   </Select.Content>
  </Select.Portal>
 </Select.Root>;
}