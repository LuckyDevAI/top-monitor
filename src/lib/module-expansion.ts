import type { ModuleId } from './top-monitor-types';
import { getHorizontalLayout, type HorizontalRowCount, getVerticalLayout, getModuleColSpan, getModuleRowSpan, type HorizontalLayout } from './window-geometry';

/** Reopened modules are a separate append-only group below the existing layout. */
export function getExpandedVerticalLayout(ids: ModuleId[], columns: number, expanded: ModuleId[]): HorizontalLayout {
  const appended = expanded.filter((id, index) => ids.includes(id) && expanded.indexOf(id) === index);
  const base = ids.filter((id) => !appended.includes(id));
  const layout = getVerticalLayout(base, columns);
  // SS1: keep the clocks/weather left and compute/network/status right.
  const ss1: ModuleId[] = ['clock', 'cpu', 'analogClock', 'gpu', 'weather', 'ram', 'calendar', 'network', 'virtualDesktops', 'sensorStatus'];
  if (columns === 2 && JSON.stringify(base) === JSON.stringify(ss1)) {
    layout.placements.set('virtualDesktops', { row: 6, col: 1, span: 1, rowSpan: 1 });
    layout.placements.set('sensorStatus', { row: 6, col: 2, span: 1, rowSpan: 1 });
    layout.rows = 6;
  }
  for (const id of appended) {
    const row = base.length || layout.placements.size ? layout.rows + 1 : 1;
    const rowSpan = getModuleRowSpan(id);
    layout.placements.set(id, { row, col: 1, span: getModuleColSpan(id, columns), rowSpan });
    layout.rows = row + rowSpan - 1;
  }
  return layout;
}

export function appendReopenedModule(order: ModuleId[], id: ModuleId): ModuleId[] {
  return [...order.filter((item) => item !== id), id];
}

/** Horizontal presets retain their existing rows; reopened modules go beneath them. */
export function getExpandedHorizontalLayout(ids: ModuleId[], rows: HorizontalRowCount, expanded: ModuleId[]): HorizontalLayout {
  const appended = expanded.filter((id, index) => ids.includes(id) && expanded.indexOf(id) === index);
  const layout = getHorizontalLayout(ids.filter((id) => !appended.includes(id)), rows);
  for (const id of appended) {
    const row = layout.placements.size ? layout.rows + 1 : 1;
    const rowSpan = getModuleRowSpan(id);
    layout.placements.set(id, { row, col: 1, span: getModuleColSpan(id, layout.columns), rowSpan });
    layout.rows = row + rowSpan - 1;
  }
  return layout;
}
