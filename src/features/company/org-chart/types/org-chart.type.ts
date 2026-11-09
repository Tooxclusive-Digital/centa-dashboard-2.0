/** One row of GET /api/org-chart/people. */
export type OrgPerson = {
  id: string;
  managerId: string | null;
  firstName: string | null;
  lastName: string | null;
  email?: string | null;
  title: string | null;
  departmentId: string | null;
  departmentName: string | null;
  locationName: string | null;
  avatar: string | null;
  isDepartmentHead: boolean | null;
};

/** A person placed in the reporting tree. */
export type OrgNode = OrgPerson & {
  name: string;
  parent: OrgNode | null;
  children: OrgNode[];
  depth: number;
  /** People in this branch, including this person. */
  size: number;
};

export type OrgIssues = {
  /** Their manager isn't active any more (left, or not in the list). */
  managerMissing: OrgNode[];
  /** People whose reporting line loops back on itself. */
  loops: OrgNode[][];
};

export type Org = {
  roots: OrgNode[];
  byId: Map<string, OrgNode>;
  issues: OrgIssues;
  departments: { id: string; name: string; color: string }[];
  levels: number;
};
