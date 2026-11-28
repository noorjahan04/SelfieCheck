import { Chip, type ChipProps } from '@mui/material';
import type { SubmissionStatus } from '@selfiecheck/shared';

const STATUS_DISPLAY: Record<SubmissionStatus, { label: string; color: ChipProps['color'] }> = {
  LINK_SENT: { label: 'Link sent', color: 'default' },
  SUBMITTED: { label: 'Waiting for review', color: 'info' },
  PENDING_APPROVAL: { label: 'Waiting for confirmation', color: 'warning' },
  FINAL_APPROVED: { label: 'Final: approved', color: 'success' },
  FINAL_REJECTED: { label: 'Final: rejected', color: 'error' },
  LINK_EXPIRED: { label: 'Link expired', color: 'default' },
};

export function StatusChip({ status }: { status: SubmissionStatus }) {
  const { label, color } = STATUS_DISPLAY[status];
  return <Chip size="small" variant="outlined" color={color} label={label} />;
}
