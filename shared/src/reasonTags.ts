import type { Decision } from './types';

export interface ReasonTag {
  id: string;
  label: string;
  decision: Decision;
}

export const REASON_TAGS: readonly ReasonTag[] = [
  { id: 'CLEAR_FACE', label: 'One clear, real face', decision: 'APPROVE' },
  { id: 'GOOD_QUALITY', label: 'Good photo quality', decision: 'APPROVE' },
  { id: 'RISK_EXPLAINED', label: 'Risk signals checked and explained', decision: 'APPROVE' },
  { id: 'NO_FACE', label: 'Face not clearly visible', decision: 'REJECT' },
  { id: 'DUPLICATE', label: 'Same photo used before', decision: 'REJECT' },
  { id: 'NOT_LIVE', label: 'Looks like a photo of a photo or screen', decision: 'REJECT' },
  { id: 'MANIPULATED', label: 'Looks edited or generated', decision: 'REJECT' },
  { id: 'SUSPICIOUS_BEHAVIOUR', label: 'Suspicious behaviour', decision: 'REJECT' },
];

export function reasonTagsFor(decision: Decision): readonly ReasonTag[] {
  return REASON_TAGS.filter((tag) => tag.decision === decision);
}

export function reasonTagLabel(id: string): string {
  return REASON_TAGS.find((tag) => tag.id === id)?.label ?? id;
}
