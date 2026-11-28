import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { RISK_LEVELS, type RiskLevel } from '@selfiecheck/shared';
import { useEffect, useState } from 'react';
import { riskLabel } from '../../lib/risk';
import { useDebouncedCallback } from '../../lib/useDebouncedCallback';
import { hasActiveFilters, type QueueFilters as Filters } from './queueSlice';

interface QueueFiltersProps {
  filters: Filters;
  onSearchChange: (search: string) => void;
  onRiskChange: (risk: RiskLevel | '') => void;
  onClear: () => void;
}

const RISK_OPTIONS: { value: RiskLevel | ''; label: string }[] = [
  { value: '', label: 'All' },
  ...[...RISK_LEVELS].reverse().map((level) => ({ value: level, label: riskLabel(level) })),
];

export function QueueFilters({
  filters,
  onSearchChange,
  onRiskChange,
  onClear,
}: QueueFiltersProps) {
  const [search, setSearch] = useState(filters.search);
  const debouncedSearch = useDebouncedCallback(onSearchChange, 350);

  useEffect(() => setSearch(filters.search), [filters.search]);

  const clearSearch = () => {
    setSearch('');
    onSearchChange('');
  };

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', md: 'center' }}
    >
      <TextField
        placeholder="Search name or reference, e.g. SC-0012"
        inputProps={{ 'aria-label': 'Search by name or reference' }}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          debouncedSearch(event.target.value);
        }}
        size="small"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon aria-hidden />
            </InputAdornment>
          ),
          endAdornment: search ? (
            <InputAdornment position="end">
              <IconButton size="small" aria-label="Clear search" onClick={clearSearch}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        }}
        sx={{ maxWidth: { md: 380 } }}
      />
      <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="body2" color="text.secondary" fontWeight={600} id="risk-filter-label">
          Risk
        </Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={filters.risk}
          onChange={(_event, value: RiskLevel | '' | null) => onRiskChange(value ?? '')}
          aria-labelledby="risk-filter-label"
        >
          {RISK_OPTIONS.map((option) => (
            <ToggleButton key={option.label} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      {hasActiveFilters(filters) && (
        <Button
          onClick={onClear}
          sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', md: 'center' } }}
        >
          Clear filters
        </Button>
      )}
    </Stack>
  );
}
