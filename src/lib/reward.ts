export function formatRewardLabel(value: number | null | undefined): string {
  if (value == null) return "In overleg";
  if (value === 0) return "Vriendendienst";
  return `€ ${value.toFixed(2).replace(".", ",")}`;
}
