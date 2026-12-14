import type { Status } from '../query/useAssetQuery.ts';

/** DOM markers for the map: a status pin and a cluster ring split by status share (D-02, FR-032). Plain DOM: MapLibre owns the elements. */
export const STATUS_VAR: Record<Status, string> = { GOOD: '--st-good', MAINT: '--st-maint', OUT: '--st-out' };

export interface ClusterCounts {
  count: number;
  GOOD: number;
  MAINT: number;
  OUT: number;
}

export function clusterLabel(c: ClusterCounts, statusText: Record<Status, string>, separator: string): string {
  return `${c.count}: ${(['GOOD', 'MAINT', 'OUT'] as const).map((s) => `${statusText[s]} ${c[s]}`).join(separator)}`;
}

export function pinElement(id: number, status: Status, label: string, selected: boolean, onSelect: () => void): HTMLElement {
  const el = document.createElement('div');
  el.className = `pin plain ${status}${selected ? ' on' : ''}`;
  el.setAttribute('role', 'button');
  el.tabIndex = 0;
  el.dataset.assetId = String(id);
  el.setAttribute('aria-label', label);
  el.onclick = (event) => {
    event.stopPropagation();
    onSelect();
  };
  el.onkeydown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };
  return el;
}

export function clusterElement(counts: ClusterCounts, label: string, onOpen: () => void): HTMLElement {
  const n = counts.count;
  const size = n < 10 ? 38 : n < 100 ? 46 : 56;
  const c = size / 2;
  const r = c - 5;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const segments = (['GOOD', 'MAINT', 'OUT'] as const)
    .map((s) => {
      const length = (circumference * counts[s]) / n;
      const circle = `<circle r="${r}" cx="${c}" cy="${c}" fill="none" style="stroke:var(${STATUS_VAR[s]})" stroke-width="6" stroke-dasharray="${length} ${circumference - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${c} ${c})"/>`;
      offset += length;
      return circle;
    })
    .join('');
  const el = document.createElement('div');
  el.className = 'clu';
  el.setAttribute('role', 'button');
  el.tabIndex = 0;
  el.setAttribute('aria-label', label);
  el.title = label;
  el.innerHTML = `<svg width="${size}" height="${size}" aria-hidden="true"><circle r="${r + 3}" cx="${c}" cy="${c}" style="fill:var(--surface)"/>${segments}<text x="${c}" y="${c}" dominant-baseline="central" text-anchor="middle" font-size="${n < 1000 ? 12 : 11}" font-weight="800" style="fill:var(--text);font-family:Tajawal,sans-serif">${n}</text></svg>`;
  el.onclick = onOpen;
  el.onkeydown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };
  return el;
}
