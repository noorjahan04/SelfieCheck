import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Button, Chip, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { darkButton } from '../theme';
import { usePermission } from '../features/auth/usePermission';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Small pill next to the title, for example "13 waiting". */
  badge?: string | null;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Set to false on pages where the "New link" button makes no sense. */
  showNewLink?: boolean;
  children?: ReactNode;
}

/** Title on the left; Refresh and New link actions on the right, the same on every page. */
export function PageHeader({
  title,
  subtitle,
  badge,
  onRefresh,
  refreshing = false,
  showNewLink = true,
  children,
}: PageHeaderProps) {
  const canCreateLink = usePermission('link:create');
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'flex-start', sm: 'center' }}
      justifyContent="space-between"
    >
      <div>
        <Stack direction="row" spacing={1.5} alignItems="center" mb={0.5}>
          <Typography variant="h1">{title}</Typography>
          {badge && <Chip color="primary" size="small" variant="outlined" label={badge} />}
        </Stack>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </div>
      <Stack direction="row" spacing={1.25}>
        {children}
        {onRefresh && (
          <Button
            variant="outlined"
            color="primary"
            startIcon={<RefreshIcon />}
            onClick={onRefresh}
            disabled={refreshing}
            sx={{ color: 'text.primary', background: '#fff' }}
          >
            Refresh
          </Button>
        )}
        {showNewLink && canCreateLink && (
          <Button
            component={RouterLink}
            to="/staff/links/new"
            variant="contained"
            startIcon={<AddIcon />}
            sx={{
              background: darkButton.background,
              '&:hover': { background: darkButton.hover },
            }}
          >
            New link
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
