import { List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import type { Risk } from '../../api/types';
import { RiskBadge } from '../../components/RiskBadge';

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
  points: { fontVariantNumeric: 'tabular-nums', color: theme.palette.text.secondary },
}));

export function RiskPanel({ risk }: { risk: Risk | null }) {
  const { classes } = useStyles();
  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="risk-title"
    >
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
        <Typography variant="h2" id="risk-title">
          Risk
        </Typography>
        {risk && <RiskBadge level={risk.level} score={risk.score} size="medium" />}
      </Stack>
      {risk ? (
        <List dense>
          {risk.reasons.map((reason) => (
            <ListItem key={reason.code} disableGutters>
              <ListItemText primary={reason.message} />
              {reason.points > 0 && (
                <Typography variant="body2" className={classes.points}>
                  +{reason.points}
                </Typography>
              )}
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography color="text.secondary">Risk is checked once the selfie arrives.</Typography>
      )}
      <Typography variant="body2" color="text.secondary">
        These are automatic hints to guide you, not proof. You make the decision.
      </Typography>
    </Paper>
  );
}
