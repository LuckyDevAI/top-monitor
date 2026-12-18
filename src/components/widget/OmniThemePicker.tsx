import { Check } from "lucide-react";
import { OMNI_THEMES, type OmniTheme } from "@/lib/omni-header";

export function OmniThemePicker({ value, onChange, label }: {
 value: OmniTheme;
 onChange: (value: OmniTheme) => void;
 label: string;
}) {
 return <div role="group" aria-label={label} className="space-y-1.5" data-theme-list="inline">
  {OMNI_THEMES.map(([id, name]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} data-theme-preview={id} className="omni-action omni-theme-option w-full focus-visible:outline-2 focus-visible:outline-ring">
   <span className="omni-theme-swatch" aria-hidden="true" /><span className="min-w-0 flex-1">{name}</span>
   {id === value && <Check className="omni-theme-check size-4" aria-hidden="true" />}
  </button>)}
 </div>;
}
