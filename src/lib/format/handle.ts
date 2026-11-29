/** How a handle is shown outside the profile page: no @, first letter capitalised */
export function shownName(handle: string): string {
  return handle.charAt(0).toUpperCase() + handle.slice(1);
}
