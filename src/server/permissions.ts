export function hasPermission(userId: string | undefined, permissions: string[] | undefined, required: string) {
  return Boolean(userId && permissions?.includes(required));
}

export function hasAnyPermission(
  userId: string | undefined,
  permissions: string[] | undefined,
  requiredList: string[]
) {
  if (!userId || !permissions?.length) return false;
  return requiredList.some((required) => permissions.includes(required));
}
