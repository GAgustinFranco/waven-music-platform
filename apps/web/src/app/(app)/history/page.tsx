import { pageTitle } from '@/lib/i18n/server';
import { HistoryView } from '@/features/history/history-view';

export const generateMetadata = pageTitle('history');

export default function HistoryPage() {
  return <HistoryView />;
}
