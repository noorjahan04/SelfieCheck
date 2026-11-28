import FactCheckIcon from '@mui/icons-material/FactCheck';
import HistoryIcon from '@mui/icons-material/History';
import RuleIcon from '@mui/icons-material/Rule';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useSearchParams } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import { safeNextPath } from '../../lib/navigation';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { login } from './authSlice';
import { sidebarBackground } from '../../theme';
import { DEMO_LOGINS } from './demoLogins';

interface LoginForm {
  email: string;
  password: string;
}

const HIGHLIGHTS = [
  { Icon: RuleIcon, text: 'Two people on every decision: one proposes, a different one confirms.' },
  { Icon: FactCheckIcon, text: 'Every selfie comes with a risk level and plain-language reasons.' },
  { Icon: HistoryIcon, text: 'Every key action is written to a history that cannot be edited.' },
];

const useStyles = makeStyles()((theme) => ({
  root: {
    minHeight: '100dvh',
    display: 'grid',
    background: theme.palette.background.default,
    [theme.breakpoints.up('md')]: { gridTemplateColumns: '1.1fr 1fr' },
  },
  brandPanel: {
    display: 'none',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: theme.spacing(4),
    padding: theme.spacing(8),
    color: '#fff',
    background: sidebarBackground,
    [theme.breakpoints.up('md')]: { display: 'flex' },
  },
  brandRow: { display: 'flex', alignItems: 'center', gap: theme.spacing(1.5), fontWeight: 750 },
  logo: {
    display: 'grid',
    placeItems: 'center',
    width: 40,
    height: 40,
    borderRadius: 12,
    color: '#fff',
    background: 'rgba(255, 255, 255, 0.12)',
  },
  highlights: { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: theme.spacing(2) },
  highlight: { display: 'flex', gap: theme.spacing(1.5), alignItems: 'flex-start' },
  highlightIcon: { flexShrink: 0, opacity: 0.9 },
  formSide: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(3, 2),
  },
  card: {
    width: '100%',
    maxWidth: 420,
    display: 'grid',
    gap: theme.spacing(2.5),
  },
  mobileBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    fontWeight: 750,
    [theme.breakpoints.up('md')]: { display: 'none' },
  },
  mobileLogo: {
    display: 'grid',
    placeItems: 'center',
    width: 34,
    height: 34,
    borderRadius: 10,
    color: '#fff',
    background: theme.palette.primary.dark,
  },
  demo: {
    padding: theme.spacing(2),
    borderRadius: 12,
    border: `1px dashed ${theme.palette.divider}`,
    background: theme.palette.background.paper,
  },
}));

export function LoginPage() {
  const { classes } = useStyles();
  const dispatch = useAppDispatch();
  const { user, loginStatus, loginError } = useAppSelector((state) => state.auth);
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const next = safeNextPath(searchParams.get('next'));
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({ defaultValues: { email: '', password: '' } });

  if (user) return <Navigate to={next} replace />;

  const onSubmit = (values: LoginForm) => void dispatch(login(values));
  const submitting = loginStatus === 'loading';

  const fillDemo = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  return (
    <Box component="main" className={classes.root}>
      <section className={classes.brandPanel} aria-label="About SelfieCheck">
        <div className={classes.brandRow}>
          <span className={classes.logo} aria-hidden>
            <VerifiedUserIcon />
          </span>
          <Typography component="p" variant="h2">
            SelfieCheck Ops
          </Typography>
        </div>
        <div>
          <Typography component="p" variant="h1" sx={{ fontSize: '2.25rem' }} gutterBottom>
            Spot fraud before a loan is given.
          </Typography>
          <Typography sx={{ opacity: 0.85 }}>
            Review customer selfies together, with clear hints and a clear trail.
          </Typography>
        </div>
        <ul className={classes.highlights}>
          {HIGHLIGHTS.map(({ Icon, text }) => (
            <li key={text} className={classes.highlight}>
              <Icon className={classes.highlightIcon} aria-hidden />
              <Typography>{text}</Typography>
            </li>
          ))}
        </ul>
      </section>

      <div className={classes.formSide}>
        <Stack
          spacing={2.5}
          component="form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className={classes.card}
        >
          <div className={classes.mobileBrand}>
            <span className={classes.mobileLogo} aria-hidden>
              <VerifiedUserIcon fontSize="small" />
            </span>
            SelfieCheck Ops
          </div>
          <div>
            <Typography variant="h1" gutterBottom>
              Welcome back
            </Typography>
            <Typography color="text.secondary">Sign in with your staff account.</Typography>
          </div>

          {loginError && (
            <Alert severity="error" role="alert">
              {loginError.message}
            </Alert>
          )}

          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            autoFocus
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            {...register('email', {
              required: 'Enter your email.',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address.' },
            })}
          />
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            {...register('password', { required: 'Enter your password.' })}
          />
          <Button type="submit" variant="contained" size="large" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>

          {import.meta.env.DEV ? (
            <div className={classes.demo}>
              <Typography variant="body2" fontWeight={700} gutterBottom>
                Demo accounts (development only)
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {DEMO_LOGINS.map((demo) => (
                  <Chip
                    key={demo.email}
                    clickable
                    color="primary"
                    variant="outlined"
                    label={demo.label}
                    title={demo.hint}
                    onClick={() => fillDemo(demo.email, demo.password)}
                  />
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary" component="p" mt={1}>
                Tap one to fill the form, then press Sign in.
              </Typography>
            </div>
          ) : (
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Trouble signing in? Ask your team lead.
            </Typography>
          )}
        </Stack>
      </div>
    </Box>
  );
}
