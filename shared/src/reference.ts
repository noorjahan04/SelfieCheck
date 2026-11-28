export function formatReference(sequence: number): string {
  return `SC-${String(sequence).padStart(4, '0')}`;
}

export function parseReference(text: string): number | null {
  const match = /^(?:sc-?)?(\d+)$/i.exec(text.trim());
  return match ? Number(match[1]) : null;
}
