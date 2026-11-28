import BlockIcon from '@mui/icons-material/Block';
import { MessagePage } from './MessagePage';

export function NotAllowed() {
  return (
    <MessagePage
      icon={<BlockIcon fontSize="inherit" />}
      title="You do not have access"
      message="Your role cannot open this page or do this action. If you think this is wrong, ask your team lead."
      actionLabel="Go to my work"
      actionTo="/staff"
    />
  );
}
