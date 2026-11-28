import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import type { ModuleLayoutHistory } from "@/lib/module-layout";
import type { Language } from "@/lib/top-monitor-types";

export function LayoutControls({ history, lang, onSelect }: {
  history: ModuleLayoutHistory; lang: Language; onSelect: (index: number) => void;
}) {
  const previous = lang === "it" ? "Layout precedente" : "Previous layout";
  const next = lang === "it" ? "Layout successivo" : "Next layout";
  return (
    <div className="app-no-drag flex shrink-0 items-center text-muted-foreground">
      <Button variant="ghost" size="icon" className="size-5 [&_svg]:size-3" title={previous} aria-label={previous}
        disabled={history.index === 0} onClick={() => onSelect(history.index - 1)}><ChevronLeft /></Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" className="h-5 px-0.5 font-mono text-[10px]" aria-label={lang === "it" ? "Disposizioni salvate" : "Saved layouts"}>layout</Button></DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start">
          <DropdownMenuRadioGroup value={String(history.index)} onValueChange={(value) => onSelect(Number(value))}>
            {history.entries.map((_, index) => <DropdownMenuRadioItem key={index} value={String(index)}>Layout {index + 1}</DropdownMenuRadioItem>)}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="icon" className="size-5 [&_svg]:size-3" title={next} aria-label={next}
        disabled={history.index === history.entries.length - 1} onClick={() => onSelect(history.index + 1)}><ChevronRight /></Button>
    </div>
  );
}