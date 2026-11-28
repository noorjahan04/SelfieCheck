import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong';
import FaceRetouchingNaturalIcon from '@mui/icons-material/FaceRetouchingNatural';
import LockIcon from '@mui/icons-material/Lock';
import MasksIcon from '@mui/icons-material/Masks';
import PersonIcon from '@mui/icons-material/Person';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import { Button, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import { ActionBar } from '../ActionBar';

const TIPS = [
  { Icon: WbSunnyIcon, title: 'Good light', text: 'Light on your face, not behind you' },
  { Icon: CenterFocusStrongIcon, title: 'Look straight', text: 'Phone at eye level, hold still' },
  { Icon: MasksIcon, title: 'Face uncovered', text: 'No sunglasses, hat or mask' },
  { Icon: PersonIcon, title: 'Just you', text: 'Nobody else in the photo' },
];

const useStyles = makeStyles()((theme) => ({
  hero: { display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
  avatar: {
    display: 'grid',
    placeItems: 'center',
    width: 88,
    height: 88,
    borderRadius: '50%',
    marginBottom: theme.spacing(2),
    color: theme.palette.primary.main,
    background: `${theme.palette.primary.main}14`,
  },
  tips: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: theme.spacing(1.25),
    margin: 0,
    padding: 0,
    listStyle: 'none',
  },
  tip: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.5),
    padding: theme.spacing(1.5),
    borderRadius: 14,
    background: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
  },
  tipIcon: { color: theme.palette.primary.main },
  privacy: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'flex-start',
    color: theme.palette.text.secondary,
  },
}));

export function WelcomeStep({ firstName, onStart }: { firstName: string; onStart: () => void }) {
  const { classes } = useStyles();
  return (
    <>
      <div className={classes.hero}>
        <div className={classes.avatar} aria-hidden>
          <FaceRetouchingNaturalIcon sx={{ fontSize: 48 }} />
        </div>
        <Typography variant="h1" gutterBottom>
          Hi {firstName}, let's check it's you
        </Typography>
        <Typography color="text.secondary">
          Take one quick selfie. It takes about a minute.
        </Typography>
      </div>

      <section aria-labelledby="tips-title">
        <Typography variant="h2" id="tips-title" gutterBottom>
          Tips for a good photo
        </Typography>
        <ul className={classes.tips}>
          {TIPS.map(({ Icon, title, text }) => (
            <li key={title} className={classes.tip}>
              <Icon className={classes.tipIcon} aria-hidden />
              <Typography variant="body2" fontWeight={700}>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {text}
              </Typography>
            </li>
          ))}
        </ul>
      </section>

      <Typography variant="body2" className={classes.privacy}>
        <LockIcon fontSize="small" aria-hidden />
        We will ask to use your camera. Your photo is only used to check your application.
      </Typography>

      <ActionBar>
        <Button
          variant="contained"
          size="large"
          startIcon={<CameraAltIcon />}
          onClick={onStart}
          fullWidth
        >
          Start camera
        </Button>
      </ActionBar>
    </>
  );
}
