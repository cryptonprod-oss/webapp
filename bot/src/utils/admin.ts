export function isAdmin(userId: number | undefined, admins: string) {
  if (!userId) return false;
  const allowed = admins.split(',').map((x) => x.trim());
  return allowed.includes(String(userId));
}
