import { MenuItem, Pagination, Stack, TextField, Typography } from '@mui/material';
import { PAGE_SIZE_OPTIONS } from './queueSlice';

interface QueuePaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function QueuePagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: QueuePaginationProps) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems="center"
      justifyContent="space-between"
      sx={{ px: 2.5, py: 2, borderTop: 1, borderColor: 'divider' }}
    >
      <Typography variant="body2" color="text.secondary" role="status">
        Showing {first}–{last} of {total} {total === 1 ? 'submission' : 'submissions'}
      </Typography>
      <Stack direction="row" spacing={2} alignItems="center">
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" color="text.secondary" id="page-size-label">
            Per page
          </Typography>
          <TextField
            select
            size="small"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            SelectProps={{ SelectDisplayProps: { 'aria-labelledby': 'page-size-label' } }}
            sx={{ width: 80 }}
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
        <Pagination
          count={pages}
          page={page}
          onChange={(_event, next) => onPageChange(next)}
          variant="outlined"
          shape="rounded"
          color="primary"
        />
      </Stack>
    </Stack>
  );
}
