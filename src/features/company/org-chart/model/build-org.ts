import type { Org, OrgNode, OrgPerson } from "../types/org-chart.type";

/** Fixed order, so a department keeps its colour. Text never uses these. */
const DEPARTMENT_COLORS = [
  "#00809A",
  "#F2546B",
  "#B8790A",
  "#5B4FB5",
  "#2E8B57",
  "#C0547A",
  "#3A6EA5",
  "#8A6D3B",
];

const byPriority = (a: OrgNode, b: OrgNode) =>
  Number(Boolean(b.isDepartmentHead)) - Number(Boolean(a.isDepartmentHead)) ||
  b.size - a.size ||
  a.name.localeCompare(b.name);

/**
 * Builds the reporting tree from a flat list in one pass. Someone whose
 * manager has left becomes a top-level person and is flagged; a reporting
 * loop is broken at one person so everyone still appears, and flagged too.
 */
export function buildOrg(people: OrgPerson[]): Org {
  const byId = new Map<string, OrgNode>();
  for (const person of people) {
    byId.set(person.id, {
      ...person,
      name: `${person.firstName ?? ""} ${person.lastName ?? ""}`.trim() || person.email || "Unnamed",
      parent: null,
      children: [],
      depth: 0,
      size: 1,
    });
  }

  const managerMissing: OrgNode[] = [];
  for (const node of byId.values()) {
    const manager = node.managerId ? byId.get(node.managerId) : undefined;
    if (manager && manager.id !== node.id) node.parent = manager;
    else if (node.managerId && node.managerId !== node.id) managerMissing.push(node);
  }

  // Loops: walking up never reaches a top. Cut each loop at its first member.
  const loops: OrgNode[][] = [];
  const settled = new Set<string>();
  for (const start of byId.values()) {
    const seen: OrgNode[] = [];
    const onWalk = new Set<string>();
    let cursor: OrgNode | null = start;
    while (cursor && !settled.has(cursor.id) && !onWalk.has(cursor.id)) {
      onWalk.add(cursor.id);
      seen.push(cursor);
      cursor = cursor.parent;
    }
    if (cursor && onWalk.has(cursor.id)) {
      const loop = seen.slice(seen.indexOf(cursor));
      loops.push(loop);
      loop[0].parent = null;
    }
    seen.forEach((node) => settled.add(node.id));
  }

  const roots: OrgNode[] = [];
  for (const node of byId.values()) {
    if (node.parent) node.parent.children.push(node);
    else roots.push(node);
  }

  // Depth top-down, then branch sizes bottom-up, without recursion.
  const order: OrgNode[] = [];
  const stack = [...roots];
  while (stack.length) {
    const node = stack.pop()!;
    order.push(node);
    for (const child of node.children) {
      child.depth = node.depth + 1;
      stack.push(child);
    }
  }
  for (let i = order.length - 1; i >= 0; i--) {
    const node = order[i];
    node.size = 1 + node.children.reduce((sum, child) => sum + child.size, 0);
  }
  for (const node of order) node.children.sort(byPriority);
  roots.sort(byPriority);

  const departmentNames = new Map<string, string>();
  for (const node of byId.values()) {
    if (node.departmentId && node.departmentName) departmentNames.set(node.departmentId, node.departmentName);
  }
  const departments = [...departmentNames]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([id, name], index) => ({ id, name, color: DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length] }));

  return {
    roots,
    byId,
    issues: { managerMissing, loops },
    departments,
    levels: order.reduce((max, node) => Math.max(max, node.depth + 1), 0),
  };
}

/** The person and everyone above them, top first. */
export function chainOf(node: OrgNode | undefined) {
  const chain: OrgNode[] = [];
  for (let cursor = node ?? null; cursor; cursor = cursor.parent) chain.unshift(cursor);
  return chain;
}

/** Everyone in a branch, for blocking a manager change that would loop. */
export function branchIds(node: OrgNode) {
  const ids = new Set<string>();
  const stack = [node];
  while (stack.length) {
    const current = stack.pop()!;
    ids.add(current.id);
    stack.push(...current.children);
  }
  return ids;
}
