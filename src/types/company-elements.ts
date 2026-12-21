type Named = { id: string; name: string };

/** The lists employee forms pick from (GET /company/company-elements). */
export type CompanyElements = {
  templates?: Named[];
  roles?: Named[];
  departments?: Named[];
  jobRoles?: { id: string; title: string }[];
  costCenters?: Named[];
  payGroups?: Named[];
  locations?: (Named & { isPrimary?: boolean | null })[];
};
