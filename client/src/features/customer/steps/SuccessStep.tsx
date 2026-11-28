import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { Box, Button, List, ListItem, ListItemIcon, ListItemText, Typography } from '@mui/material';
import { useState } from 'react';
import { keyframes } from 'tss-react';
import { makeStyles } from 'tss-react/mui';

const pop = keyframes`
  from { transform: scale(0.6); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
`;

const NEXT_STEPS = [
  'Our team checks your selfie.',
  'We will contact you if we need anything else.',
  'You can close this page now.',
];

const useStyles = makeStyles()((theme) => ({
  root: { display: 'flex', flexDirection: 'column', gap: theme.spacing(2.5) },
  hero: { textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  badge: {
    display: 'grid',
    placeItems: 'center',
    width: 88,
    height: 88,
    borderRadius: '50%',
    marginBottom: theme.spacing(2),
    color: '#fff',
    background: theme.palette.success.main,
    boxShadow: `0 0 0 10px ${theme.palette.success.main}22`,
    animation: `${pop} 320ms ease-out`,
  },
  referenceCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing(1.5),
    padding: theme.spacing(2),
    borderRadius: 16,
    border: `2px dashed ${theme.palette.primary.light}`,
    background: `${theme.palette.primary.light}12`,
  },
  reference: {
    fontSize: '1.75rem',
    fontWeight: 800,
    letterSpacing: 2,
    fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
    userSelect: 'all',
  },
  stepNumber: {
    display: 'grid',
    placeItems: 'center',
    width: 26,
    height: 26,
    borderRadius: '50%',
    fontSize: '0.8125rem',
    fontWeight: 700,
    color: theme.palette.primary.main,
    background: `${theme.palette.primary.light}22`,
  },
}));

export function SuccessStep({ reference }: { reference: string }) {
  const { classes } = useStyles();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Box className={classes.root}>
      <div className={classes.hero} role="status">
        <div className={classes.badge} aria-hidden>
          <CheckIcon sx={{ fontSize: 48 }} />
        </div>
        <Typography variant="h1" gutterBottom>
          Thank you, we received your selfie
        </Typography>
        <Typography color="text.secondary">
          Keep your reference number. Quote it if you contact our support team.
        </Typography>
      </div>

      <div className={classes.referenceCard}>
        <div>
          <Typography variant="overline" color="text.secondary" component="p">
            Your reference
          </Typography>
          <span className={classes.reference}>{reference}</span>
        </div>
        <Button
          variant={copied ? 'contained' : 'outlined'}
          color={copied ? 'success' : 'primary'}
          startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
          onClick={() => void copy()}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      <section aria-labelledby="next-title">
        <Typography variant="h2" id="next-title">
          What happens next
        </Typography>
        <List dense component="ol">
          {NEXT_STEPS.map((text, index) => (
            <ListItem key={text} disableGutters>
              <ListItemIcon sx={{ minWidth: 40 }}>
                <span className={classes.stepNumber} aria-hidden>
                  {index + 1}
                </span>
              </ListItemIcon>
              <ListItemText primary={text} />
            </ListItem>
          ))}
        </List>
      </section>
    </Box>
  );
}
