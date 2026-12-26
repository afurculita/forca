// Forca fork: a task's title as the Tasks tab shows it: the kind icon says "Decide" or "Verify".
export function taskTitle(title: string): string {
  const rest = title.replace(/^(decide|verify|check):\s*/i, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title
}
