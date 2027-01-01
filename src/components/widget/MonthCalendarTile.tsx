import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthDays } from "@/lib/month-calendar";
import { ModuleCollapseButton } from "./ModuleControls";

export function MonthCalendarTile({ language, onCollapse }: { language: string; onCollapse: () => void }) {
 const [calendar, setCalendar] = useState<{ today: Date; month: Date } | null>(null);
 const today = calendar?.today;
 const month = calendar?.month;
 useEffect(() => {
  const update = () => {
   const now = new Date();
   setCalendar(current => {
    const followingToday = !current || (
     current.month.getFullYear() === current.today.getFullYear() &&
     current.month.getMonth() === current.today.getMonth()
    );
    return { today: now, month: followingToday ? now : current.month };
   });
  };
  const onVisible = () => { if (document.visibilityState === "visible") update(); };
  update();
  const timer = setInterval(update, 60000);
  window.addEventListener("focus", update);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
   clearInterval(timer);
   window.removeEventListener("focus", update);
   document.removeEventListener("visibilitychange", onVisible);
  };
 }, []);
 const it = language === "it";
 const locale = it ? "it-IT" : "en-GB";
 const changeMonth = (delta: number) => setCalendar(current => current ? {
  ...current, month: new Date(current.month.getFullYear(), current.month.getMonth() + delta, 1),
 } : current);
 return <section aria-label={it ? "Calendario mensile" : "Monthly calendar"} className="widget-tile month-calendar h-full p-1">
  <div className="flex items-center justify-between text-[8px] text-muted-foreground"><span className="sensor-title">{it ? "Calendario" : "Calendar"}</span><ModuleCollapseButton label={it ? "Riduci modulo" : "Collapse module"} moduleName={it ? "Calendario mensile" : "Monthly calendar"} onClick={onCollapse} /></div>
  {today && month && <>
   <div className="month-calendar-date">{new Intl.DateTimeFormat(locale, { weekday: "long" }).format(today)} {new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(today)}</div>
   <div className="flex items-center justify-between text-[7px] font-semibold"><button aria-label={it ? "Mese precedente" : "Previous month"} onClick={() => changeMonth(-1)}><ChevronLeft className="size-3" /></button><span>{new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit" }).format(month)}</span><button aria-label={it ? "Mese successivo" : "Next month"} onClick={() => changeMonth(1)}><ChevronRight className="size-3" /></button></div>
   <div className="month-calendar-grid">{(it ? ["L", "M", "M", "G", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"]).map((day, index) => <span key={`weekday-${index}`} className="text-muted-foreground">{day}</span>)}
    {monthDays(month).map(date => <span key={date.toISOString()} data-today={date.toDateString() === today.toDateString()} data-outside={date.getMonth() !== month.getMonth()}>{date.getDate()}</span>)}
   </div>
  </>}
 </section>;
}