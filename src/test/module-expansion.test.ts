import { describe, it, expect } from 'vitest';
import { getExpandedVerticalLayout, getExpandedHorizontalLayout, appendReopenedModule } from '@/lib/module-expansion';
import { MODULE_ORDER } from '@/lib/i18n';
import type { ModuleId } from '@/lib/top-monitor-types';

describe('module reopening', () => {
  it('keeps the previous saved SS1 left/right groups', () => {
    const ids: ModuleId[] = ["clock", "cpu", "analogClock", "gpu", "weather", "ram", "calendar", "network", "virtualDesktops", "sensorStatus"];
    const layout = getExpandedVerticalLayout(ids, 2, []);
    for (const id of ['clock', 'analogClock', 'weather', 'calendar', 'virtualDesktops'] as ModuleId[]) expect(layout.placements.get(id)?.col).toBe(1);
    for (const id of ['cpu', 'ram', 'gpu', 'network', 'sensorStatus'] as ModuleId[]) expect(layout.placements.get(id)?.col).toBe(2);
  });
  it('reopens underneath all existing modules without moving them, including a wide disk tile', () => {
    const base = MODULE_ORDER.slice(0, 10);
    for (const columns of [2, 3]) {
      const before = getExpandedVerticalLayout(base, columns, []);
      const after = getExpandedVerticalLayout([...base, 'disks', 'thermals'], columns, ['disks', 'thermals']);
      for (const id of base) expect(after.placements.get(id)).toEqual(before.placements.get(id));
      expect(after.placements.get('disks')?.row).toBe(before.rows + 1);
      expect(after.placements.get('thermals')?.row).toBe(before.rows + 3);
    }
  });
  it('reopens below the unchanged horizontal two/three-row preset', () => {
    const base = MODULE_ORDER.slice(0, 10);
    for (const rows of [2, 3] as const) {
      const before = getExpandedHorizontalLayout(base, rows, []);
      const after = getExpandedHorizontalLayout([...base, 'disks'], rows, ['disks']);
      for (const id of base) expect(after.placements.get(id)).toEqual(before.placements.get(id));
      expect(after.columns).toBe(before.columns);
      expect(after.placements.get('disks')?.row).toBe(before.rows + 1);
    }
  });
  it('places a reopened module last without duplication', () => {
    expect(appendReopenedModule(['clock', 'cpu', 'ram'], 'cpu')).toEqual(['clock', 'ram', 'cpu']);
  });
});
