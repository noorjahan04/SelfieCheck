import { Avatar } from '@mui/material';

const PALETTE = [
  { bg: '#e3f0ea', fg: '#144835' },
  { bg: '#e6f5ee', fg: '#0f6b45' },
  { bg: '#fdf1e1', fg: '#9a4a07' },
  { bg: '#fce8f3', fg: '#9d174d' },
  { bg: '#e3f1fa', fg: '#1b6a9c' },
  { bg: '#eef0f3', fg: '#3f4a5c' },
];

/** Same name, same colour, every time. */
function paletteFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function ApplicantAvatar({ firstName, lastName }: { firstName: string; lastName: string }) {
  const { bg, fg } = paletteFor(`${firstName} ${lastName}`);
  const initials = `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
  return (
    <Avatar
      aria-hidden
      sx={{ width: 34, height: 34, fontSize: '0.8125rem', fontWeight: 700, bgcolor: bg, color: fg }}
    >
      {initials}
    </Avatar>
  );
}
