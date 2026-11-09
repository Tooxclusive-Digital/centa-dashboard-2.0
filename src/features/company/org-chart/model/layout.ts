import type { OrgNode } from "../types/org-chart.type";

export const CARD_W = 248;
export const CARD_H = 92;
const H_GAP = 20;
const V_GAP = 64;
const STACK_GAP = 12;
const STACK_INDENT = 28;
const ROOT_GAP = 56;

export type PlacedNode = { node: OrgNode; x: number; y: number };
export type Edge = { from: string; to: string; d: string };
export type OrgLayout = {
  placed: PlacedNode[];
  edges: Edge[];
  width: number;
  height: number;
  at: Map<string, PlacedNode>;
};

/**
 * People in a team with no reports of their own (two or more) go in one
 * stacked block; anyone who manages others keeps their branch side by side.
 * Without this a flat team of twenty makes the chart twenty cards wide.
 */
function splitTeam(node: OrgNode) {
  const managers = node.children.filter((child) => child.children.length > 0);
  const individuals = node.children.filter((child) => child.children.length === 0);
  const stacked = individuals.length > 1 ? individuals : [];
  const branches = individuals.length > 1 ? managers : [...managers, ...individuals];
  return { branches, stacked };
}
const stackColumns = (count: number) => (count > 8 ? 2 : 1);
const stackWidth = (count: number) => {
  const cols = stackColumns(count);
  return STACK_INDENT + cols * CARD_W + (cols - 1) * H_GAP;
};

/**
 * Positions every visible card from fixed sizes, so lines are exact and
 * nothing has to be measured on screen. An expanded manager's branches sit
 * side by side under them, with their individual contributors stacked in a
 * column at the end of the row.
 */
export function layoutOrg(roots: OrgNode[], expanded: Set<string>): OrgLayout {
  const widths = new Map<string, number>();
  const open = (node: OrgNode) => expanded.has(node.id) && node.children.length > 0;

  const rowWidth = (node: OrgNode) => {
    const { branches, stacked } = splitTeam(node);
    const parts = branches.map((child) => widths.get(child.id)!);
    if (stacked.length) parts.push(stackWidth(stacked.length));
    return parts.reduce((sum, width) => sum + width, 0) + H_GAP * (parts.length - 1);
  };

  const measure = (node: OrgNode): number => {
    let width = CARD_W;
    if (open(node)) {
      node.children.forEach(measure);
      width = Math.max(CARD_W, rowWidth(node));
    }
    widths.set(node.id, width);
    return width;
  };

  const placed: PlacedNode[] = [];
  const edges: Edge[] = [];
  let bottom = 0;

  const place = (node: OrgNode, left: number, top: number) => {
    const width = widths.get(node.id)!;
    const x = left + (width - CARD_W) / 2;
    placed.push({ node, x, y: top });
    bottom = Math.max(bottom, top + CARD_H);
    if (!open(node)) return;

    const px = x + CARD_W / 2;
    const py = top + CARD_H;
    const childTop = py + V_GAP;
    const busY = py + V_GAP / 2;
    const { branches, stacked } = splitTeam(node);
    let cursor = left + (width - rowWidth(node)) / 2;

    for (const child of branches) {
      const childWidth = widths.get(child.id)!;
      const cx = cursor + childWidth / 2;
      edges.push({ from: node.id, to: child.id, d: `M${px},${py}V${busY}H${cx}V${childTop}` });
      place(child, cursor, childTop);
      cursor += childWidth + H_GAP;
    }

    if (stacked.length) {
      const cols = stackColumns(stacked.length);
      const rows = Math.ceil(stacked.length / cols);
      stacked.forEach((child, i) => {
        const col = Math.floor(i / rows);
        const row = i % rows;
        const cx = cursor + STACK_INDENT + col * (CARD_W + H_GAP);
        const cy = childTop + row * (CARD_H + STACK_GAP);
        const spine = cx - STACK_INDENT / 2;
        const mid = cy + CARD_H / 2;
        edges.push({ from: node.id, to: child.id, d: `M${px},${py}V${busY}H${spine}V${mid}H${cx}` });
        placed.push({ node: child, x: cx, y: cy });
        bottom = Math.max(bottom, cy + CARD_H);
      });
    }
  };

  let left = 0;
  roots.forEach((root, i) => {
    const width = measure(root);
    place(root, left, 0);
    left += width + (i < roots.length - 1 ? ROOT_GAP : 0);
  });

  return {
    placed,
    edges,
    width: Math.max(left, CARD_W),
    height: Math.max(bottom, CARD_H),
    at: new Map(placed.map((item) => [item.node.id, item])),
  };
}
