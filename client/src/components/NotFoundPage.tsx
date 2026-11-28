import SearchOffIcon from '@mui/icons-material/SearchOff';
import { MessagePage } from './MessagePage';

export function NotFoundPage() {
  return (
    <MessagePage
      icon={<SearchOffIcon fontSize="inherit" />}
      title="Page not found"
      message="This page does not exist or has moved."
      actionLabel="Go to the start"
      actionTo="/staff"
    />
  );
}
