/** "super_admin" becomes "Super admin". */
export function formatRole(role: string | null | undefined): string {
  if (!role) return "";
  const words = role.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
