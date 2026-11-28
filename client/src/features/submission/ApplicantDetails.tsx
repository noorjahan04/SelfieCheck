import { Paper, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import type { SubmissionDetail } from '../../api/types';
import { formatDateTime } from '../../lib/format';

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
  list: {
    display: 'grid',
    gridTemplateColumns: 'minmax(120px, max-content) 1fr',
    gap: theme.spacing(1, 2),
    margin: theme.spacing(2, 0, 0),
  },
  term: { color: theme.palette.text.secondary },
  value: { margin: 0, overflowWrap: 'anywhere' },
}));

function faceCheckLabel({ faceCount, faceScore }: SubmissionDetail['quality']): string {
  if (faceCount === null) return 'Could not run on the device';
  const found = faceCount === 1 ? 'One face found' : `${faceCount} faces found`;
  return faceScore === null ? found : `${found} (${Math.round(faceScore * 100)}% confident)`;
}

function coverLabel(faceCovered: boolean | null): string {
  if (faceCovered === null) return 'Not checked';
  return faceCovered ? 'Hand or object over the face' : 'Face not covered';
}

export function ApplicantDetails({ submission }: { submission: SubmissionDetail }) {
  const { classes } = useStyles();
  const { quality } = submission;
  const rows: [string, string][] = [
    ['Name', `${submission.firstName} ${submission.lastName}`],
    ['Reference', submission.reference],
    ['Email', submission.email ?? '—'],
    ['Phone', submission.phone ?? '—'],
    ['Link created', formatDateTime(submission.createdAt)],
    ['Submitted', formatDateTime(submission.submittedAt)],
    ['Photo tries', String(quality.attempts)],
    ['Face check', faceCheckLabel(quality)],
    ['Face covered', coverLabel(quality.faceCovered)],
    ['Brightness', quality.brightness === null ? '—' : `${quality.brightness} / 255`],
    ['Sharpness', quality.sharpness === null ? '—' : String(quality.sharpness)],
  ];

  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="details-title"
    >
      <Typography variant="h2" id="details-title">
        Applicant details
      </Typography>
      <dl className={classes.list}>
        {rows.map(([term, value]) => (
          <div key={term} style={{ display: 'contents' }}>
            <dt className={classes.term}>{term}</dt>
            <dd className={classes.value}>{value}</dd>
          </div>
        ))}
      </dl>
    </Paper>
  );
}
