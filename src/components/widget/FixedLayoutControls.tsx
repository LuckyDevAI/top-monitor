import { getStrings } from "@/lib/i18n";
import type {
  FixedLayoutPreset,
  Language,
  LayoutOrientation,
} from "@/lib/top-monitor-types";

type LabelKey =
  | "layoutFixedVertical1"
  | "layoutFixedVertical2"
  | "layoutFixedVertical3"
  | "layoutFixedHorizontal1"
  | "layoutFixedHorizontal2"
  | "layoutFixedHorizontal3";

interface FixedLayoutOption {
  id: FixedLayoutPreset;
  orientation: LayoutOrientation;
  count: 1 | 2 | 3;
  labelKey: LabelKey;
}

const OPTIONS: FixedLayoutOption[] = [
  { id: "vertical-1", orientation: "vertical", count: 1, labelKey: "layoutFixedVertical1" },
  { id: "vertical-2", orientation: "vertical", count: 2, labelKey: "layoutFixedVertical2" },
  { id: "vertical-3", orientation: "vertical", count: 3, labelKey: "layoutFixedVertical3" },
  { id: "horizontal-1", orientation: "horizontal", count: 1, labelKey: "layoutFixedHorizontal1" },
  { id: "horizontal-2", orientation: "horizontal", count: 2, labelKey: "layoutFixedHorizontal2" },
  { id: "horizontal-3", orientation: "horizontal", count: 3, labelKey: "layoutFixedHorizontal3" },
];

/** Miniature of the grid: two or three bars along the stacking direction. */
function LayoutGlyph({ orientation, count }: { orientation: LayoutOrientation; count: number }) {
  const vertical = orientation === "vertical";
  return (
    <span
      aria-hidden="true"
      className={`flex size-4 shrink-0 items-center justify-center gap-[2px] ${
        vertical ? "flex-row" : "flex-col"
      }`}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={
            vertical
              ? "h-full w-[3px] rounded-[1px] border-[1.5px] border-current"
              : "h-[3px] w-full rounded-[1px] border-[1.5px] border-current"
          }
        />
      ))}
    </span>
  );
}

export function FixedLayoutControls({
  lang,
  orientation,
  verticalColumns,
  horizontalRows,
  onSelect,
}: {
  lang: Language;
  orientation: LayoutOrientation;
  verticalColumns: 1 | 2 | 3;
  horizontalRows: 1 | 2 | 3;
  onSelect: (preset: FixedLayoutPreset) => void;
}) {
  const t = getStrings(lang);
  const isActive = (option: FixedLayoutOption) =>
    option.orientation === "vertical"
      ? orientation === "vertical" && verticalColumns === option.count
      : orientation === "horizontal" && horizontalRows === option.count;

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t.layoutFixedTitle}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {OPTIONS.map((option) => {
          const active = isActive(option);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(option.id)}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-md border px-1 py-1.5 text-[10px] font-medium transition-colors ${
                active
                  ? "border-primary/80 bg-primary/15 text-foreground"
                  : "border-border/70 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <LayoutGlyph orientation={option.orientation} count={option.count} />
              <span className="w-full text-center leading-tight">{t[option.labelKey]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
