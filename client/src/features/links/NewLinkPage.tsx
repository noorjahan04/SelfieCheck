import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {
  Alert,
  Button,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { makeStyles } from 'tss-react/mui';
import { PageHeader } from '../../components/PageHeader';
import type { CreatedLink, NewLinkPayload } from '../../api/types';
import { formatTime } from '../../lib/format';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createLink } from './linksSlice';

const useStyles = makeStyles()((theme) => ({
  panel: { padding: theme.spacing(2.5), borderRadius: 14 },
  url: { overflowWrap: 'anywhere', fontFamily: 'ui-monospace, Menlo, Consolas, monospace' },
}));

function LinkActions({ link }: { link: CreatedLink }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Stack direction="row">
      <Tooltip title={copied ? 'Copied' : 'Copy link'}>
        <IconButton aria-label={`Copy link for ${link.reference}`} onClick={() => void copy()}>
          <ContentCopyIcon />
        </IconButton>
      </Tooltip>
      <Tooltip title="Open as the customer">
        <IconButton
          aria-label={`Open link for ${link.reference} in a new tab`}
          component="a"
          href={link.url}
          target="_blank"
          rel="noreferrer"
        >
          <OpenInNewIcon />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

export function NewLinkPage() {
  const { classes } = useStyles();
  const dispatch = useAppDispatch();
  const { created, status, error } = useAppSelector((state) => state.links);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewLinkPayload>({
    defaultValues: { firstName: '', lastName: '', email: '', phone: '' },
  });

  const onSubmit = async (values: NewLinkPayload) => {
    const result = await dispatch(createLink(values));
    if (createLink.fulfilled.match(result)) reset();
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="New customer link"
        subtitle="Create a personal, single-use selfie link. In this demo no message is sent: copy the link or open it to act as the customer."
        showNewLink={false}
      />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} md={5}>
          <Paper variant="outlined" className={classes.panel}>
            <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} noValidate>
              <Typography variant="h2">Applicant</Typography>
              <TextField
                label="First name"
                required
                placeholder="e.g. Noor"
                error={Boolean(errors.firstName)}
                helperText={errors.firstName?.message}
                {...register('firstName', {
                  validate: (value) => value.trim() !== '' || 'Enter a first name.',
                })}
              />
              <TextField
                label="Last name"
                required
                placeholder="e.g. Jahan"
                error={Boolean(errors.lastName)}
                helperText={errors.lastName?.message}
                {...register('lastName', {
                  validate: (value) => value.trim() !== '' || 'Enter a last name.',
                })}
              />
              <TextField
                label="Email (optional)"
                type="email"
                placeholder="name@example.com"
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
                {...register('email', {
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address.' },
                })}
              />
              <TextField
                label="Phone (optional)"
                type="tel"
                placeholder="+91 98765 43210"
                {...register('phone')}
              />
              {error && (
                <Alert severity="error" role="alert">
                  {error.message}
                </Alert>
              )}
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={status === 'loading'}
              >
                {status === 'loading' ? 'Creating…' : 'Create link'}
              </Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} md={7}>
          <Paper variant="outlined" className={classes.panel}>
            <Typography variant="h2">Links created in this session</Typography>
            {created.length === 0 ? (
              <Typography color="text.secondary" mt={2}>
                New links will show here.
              </Typography>
            ) : (
              <List>
                {created.map((link) => (
                  <ListItem key={link.id} divider secondaryAction={<LinkActions link={link} />}>
                    <ListItemText
                      sx={{ pr: 10 }}
                      primary={`${link.reference} · expires at ${formatTime(link.expiresAt)}`}
                      secondary={<span className={classes.url}>{link.url}</span>}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
}
