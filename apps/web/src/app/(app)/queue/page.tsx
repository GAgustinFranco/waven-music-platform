import { pageTitle } from '@/lib/i18n/server';
import { QueueView } from '@/features/player/queue-view';

export const generateMetadata = pageTitle('queue');

export default function QueuePage() {
  return <QueueView />;
}
