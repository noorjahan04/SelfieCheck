import AddLinkIcon from '@mui/icons-material/AddLink';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import {
  Avatar,
  Box,
  ButtonBase,
  Chip,
  Divider,
  Drawer,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { hasPermission, type Permission } from '@selfiecheck/shared';
import { useEffect, useState, type ReactElement } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import { logout } from '../features/auth/authSlice';
import { fetchSummary } from '../features/dashboard/dashboardSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { sidebarBackground } from '../theme';

interface NavItem {
  to: string;
  label: string;
  icon: ReactElement;
  /** Left out for pages every signed-in member of staff may open. */
  permission?: Permission;
  /** Only highlight on this exact address, not on every page below it. */
  end?: boolean;
  /** Which queue count to show next to the label. */
  count?: 'review' | 'approval';
}

const NAV_ITEMS: NavItem[] = [
  { to: '/staff', label: 'Dashboard', icon: <DashboardOutlinedIcon />, end: true },
  {
    to: '/staff/review',
    label: 'Review queue',
    permission: 'queue:review',
    icon: <RateReviewOutlinedIcon />,
    count: 'review',
  },
  {
    to: '/staff/approval',
    label: 'Approval queue',
    permission: 'queue:approval',
    icon: <FactCheckOutlinedIcon />,
    count: 'approval',
  },
  { to: '/staff/links/new', label: 'New link', permission: 'link:create', icon: <AddLinkIcon /> },
];

const ROLE_LABELS = { REVIEWER: 'Reviewer', APPROVER: 'Approver' } as const;
const SIDEBAR_WIDTH = 248;

const useStyles = makeStyles()((theme) => ({
  skipLink: {
    position: 'absolute',
    left: -9999,
    '&:focus': { left: theme.spacing(1), top: theme.spacing(1), zIndex: 2000 },
  },
  shell: {
    minHeight: '100vh',
    background: theme.palette.background.default,
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: `${SIDEBAR_WIDTH}px 1fr`,
    },
  },
  sidebar: {
    display: 'none',
    flexDirection: 'column',
    position: 'sticky',
    top: 0,
    height: '100vh',
    background: sidebarBackground,
    color: '#fff',
    [theme.breakpoints.up('md')]: { display: 'flex' },
  },
  drawerPaper: { width: SIDEBAR_WIDTH, background: sidebarBackground, color: '#fff' },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.25),
    padding: theme.spacing(2.5, 2.5, 2),
    fontWeight: 700,
    fontSize: '1.0625rem',
  },
  logo: {
    display: 'grid',
    placeItems: 'center',
    width: 36,
    height: 36,
    borderRadius: 10,
    background: 'rgba(255, 255, 255, 0.14)',
  },
  nav: { display: 'grid', gap: 4, padding: theme.spacing(1, 1.5) },
  navLink: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.1, 1.5),
    borderRadius: 10,
    color: 'rgba(255, 255, 255, 0.74)',
    textDecoration: 'none',
    fontWeight: 500,
    fontSize: '0.9375rem',
    '&:hover': { background: 'rgba(255, 255, 255, 0.07)', color: '#fff' },
    '&.active': { background: 'rgba(255, 255, 255, 0.14)', color: '#fff', fontWeight: 600 },
    '&:focus-visible': { outline: '2px solid #fff', outlineOffset: -2 },
    '& svg': { fontSize: 22 },
  },
  navCount: {
    marginLeft: 'auto',
    minWidth: 24,
    padding: '1px 8px',
    borderRadius: 999,
    fontSize: '0.75rem',
    fontWeight: 700,
    textAlign: 'center',
    background: '#a9e4c9',
    color: '#0e3526',
  },
  sidebarFooter: { marginTop: 'auto', padding: theme.spacing(1.5) },
  topBar: {
    position: 'sticky',
    top: 0,
    zIndex: theme.zIndex.appBar,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(1.25, 3),
    background: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(8px)',
    borderBottom: `1px solid ${theme.palette.divider}`,
    [theme.breakpoints.down('md')]: { padding: theme.spacing(1, 1.5) },
  },
  menuButton: { [theme.breakpoints.up('md')]: { display: 'none' } },
  crumbs: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    minWidth: 0,
    fontSize: '0.9375rem',
    color: theme.palette.text.secondary,
    '& strong': { color: theme.palette.text.primary, fontWeight: 650 },
    '& svg': { fontSize: 18 },
  },
  today: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.75),
    padding: theme.spacing(0.6, 1.5),
    borderRadius: 999,
    fontSize: '0.8125rem',
    fontWeight: 500,
    color: theme.palette.text.secondary,
    background: theme.palette.background.default,
    border: `1px solid ${theme.palette.divider}`,
    whiteSpace: 'nowrap',
    '& svg': { fontSize: 15 },
    [theme.breakpoints.down('md')]: { display: 'none' },
  },
  spacer: { flexGrow: 1 },
  profile: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.25),
    padding: theme.spacing(0.5, 1),
    borderRadius: 10,
    textAlign: 'left',
  },
  profileText: { lineHeight: 1.25, [theme.breakpoints.down('sm')]: { display: 'none' } },
  avatar: {
    width: 36,
    height: 36,
    fontSize: '0.875rem',
    fontWeight: 700,
    background: theme.palette.primary.main,
  },
  main: {
    padding: theme.spacing(3),
    maxWidth: 1440,
    [theme.breakpoints.down('sm')]: { padding: theme.spacing(2) },
  },
}));

function sectionFor(pathname: string): string {
  if (pathname.startsWith('/staff/review')) return 'Review queue';
  if (pathname.startsWith('/staff/approval')) return 'Approval queue';
  if (pathname.startsWith('/staff/links')) return 'New link';
  if (pathname.startsWith('/staff/submissions')) return 'Submission';
  return 'Dashboard';
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function StaffLayout() {
  const { classes } = useStyles();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const summary = useAppSelector((state) => state.dashboard.summary);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const roles = user?.roles ?? [];
  const navItems = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(roles, item.permission),
  );
  const signOut = () => void dispatch(logout());

  // Keep the counts beside "Review queue" and "Approval queue" fresh as people move around.
  // The dashboard loads its own copy, so skip it there.
  const onDashboard = location.pathname === '/staff';
  useEffect(() => {
    if (!onDashboard) void dispatch(fetchSummary());
  }, [dispatch, onDashboard, location.pathname]);

  const sectionTitle = sectionFor(location.pathname);
  const today = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const countFor = (item: NavItem): number | null => {
    if (!item.count) return null;
    return summary?.[item.count]?.total ?? null;
  };

  const brand = (
    <Typography component="p" className={classes.brand}>
      <span className={classes.logo} aria-hidden>
        <VerifiedUserIcon fontSize="small" />
      </span>
      SelfieCheck Ops
    </Typography>
  );

  const renderNav = (onNavigate?: () => void) => (
    <>
      {brand}
      <Box component="nav" aria-label="Main" className={classes.nav}>
        {navItems.map((item) => {
          const count = countFor(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={classes.navLink}
              onClick={onNavigate}
            >
              {item.icon}
              {item.label}
              {count !== null && count > 0 && (
                <span className={classes.navCount} aria-label={`${count} waiting`}>
                  {count}
                </span>
              )}
            </NavLink>
          );
        })}
      </Box>
      <div className={classes.sidebarFooter}>
        <ButtonBase
          onClick={signOut}
          className={classes.navLink}
          sx={{ width: '100%', justifyContent: 'flex-start' }}
        >
          <LogoutIcon />
          Sign out
        </ButtonBase>
      </div>
    </>
  );

  const roleLabel = roles.map((role) => ROLE_LABELS[role]).join(' · ');

  return (
    <div className={classes.shell}>
      <a href="#main" className={classes.skipLink}>
        Skip to content
      </a>

      <aside className={classes.sidebar} aria-label="Sidebar">
        {renderNav()}
      </aside>
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ className: classes.drawerPaper }}
      >
        <Box display="flex" flexDirection="column" height="100%">
          {renderNav(() => setDrawerOpen(false))}
        </Box>
      </Drawer>

      <div>
        <header className={classes.topBar}>
          <IconButton
            className={classes.menuButton}
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            edge="start"
          >
            <MenuIcon />
          </IconButton>
          <nav aria-label="Breadcrumb" className={classes.crumbs}>
            SelfieCheck Ops
            <ChevronRightIcon aria-hidden />
            <strong aria-current="page">{sectionTitle}</strong>
          </nav>
          <span className={classes.spacer} />
          <span className={classes.today}>
            <CalendarTodayOutlinedIcon aria-hidden />
            {today}
          </span>
          <ButtonBase
            className={classes.profile}
            aria-label="Account menu"
            aria-haspopup="menu"
            onClick={(event) => setMenuAnchor(event.currentTarget)}
          >
            <Avatar className={classes.avatar}>{initials(user?.name ?? '?')}</Avatar>
            <div className={classes.profileText}>
              <Typography variant="body2" fontWeight={650}>
                {user?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {roleLabel}
              </Typography>
            </div>
            <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </ButtonBase>
        </header>

        <Menu
          anchorEl={menuAnchor}
          open={menuAnchor !== null}
          onClose={() => setMenuAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Box px={2} py={1} minWidth={220}>
            <Typography fontWeight={700}>{user?.name}</Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {user?.email}
            </Typography>
            <Stack direction="row" spacing={0.5}>
              {roles.map((role) => (
                <Chip
                  key={role}
                  size="small"
                  variant="outlined"
                  color="primary"
                  label={ROLE_LABELS[role]}
                />
              ))}
            </Stack>
          </Box>
          <Divider />
          <MenuItem onClick={signOut}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            Sign out
          </MenuItem>
        </Menu>

        <main id="main" className={classes.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
