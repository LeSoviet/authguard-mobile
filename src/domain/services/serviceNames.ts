/** Human name for a billing code. The code stays on screen as office detail. */
export function serviceName(cptCode: string): string {
  switch (cptCode.trim()) {
    case "97153":
      return "One-to-one therapy";
    case "97155":
      return "Family session";
    case "97156":
      return "Group session";
    default:
      return "Therapy service";
  }
}
