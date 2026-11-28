import { Chip, Paper, Stack, Typography } from '@mui/material';
import { reasonTagLabel } from '@selfiecheck/shared';
import { makeStyles } from 'tss-react/mui';
import type { SubmissionDetail } from '../../api/types';
import { formatDateTime } from '../../lib/format';

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
  comment: { whiteSpace: 'pre-wrap' },
}));

type Review = NonNullable<SubmissionDetail['review']>;

export function ReviewSummary({ review }: { review: Review }) {
  const { classes } = useStyles();
  const approve = review.decision === 'APPROVE';
  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="review-title"
    >
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="h2" id="review-title">
            First decision
          </Typography>
          <Chip
            color={approve ? 'success' : 'error'}
            label={approve ? 'Approve' : 'Reject'}
            size="small"
          />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          By {review.reviewer.name} on {formatDateTime(review.reviewedAt)}
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {review.reasonTags.map((tag) => (
            <Chip key={tag} variant="outlined" size="small" label={reasonTagLabel(tag)} />
          ))}
        </Stack>
        <Typography className={classes.comment}>{review.comment}</Typography>
      </Stack>
    </Paper>
  );
}
