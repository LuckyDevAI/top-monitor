import { Moon, Sun } from "lucide-react";
import type { OmniTheme } from "@/lib/omni-header";

export function OmniThemeSwitch({ value, onChange, label, darkLabel, lightLabel }: {
 value: OmniTheme;
 onChange: (value: OmniTheme) => void;
 label: string;
 darkLabel: string;
 lightLabel: string;
}) {
 const dark = value === "dark";
 return <button
  type="button"
  role="switch"
  aria-checked={dark}
  aria-label={label}
  onClick={() => onChange(dark ? "light" : "dark")}
  className="omni-action w-full justify-between"
 >
  <span className="flex min-w-0 items-center gap-2">
   {dark ? <Moon className="size-4 shrink-0" /> : <Sun className="size-4 shrink-0" />}
   <span className="truncate">{dark ? darkLabel : lightLabel}</span>
  </span>
  <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full border border-border bg-secondary">
   <span className={`absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full bg-foreground transition-all ${dark ? "left-0.5" : "left-[18px]"}`} />
  </span>
 </button>;
}