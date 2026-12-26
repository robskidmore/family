/** A Member role's display label, e.g. "admin" -> "Admin". */
export function roleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}
