import { pageTitle } from '@/lib/i18n/server';
import { ProfileView } from '@/features/profile/profile-view';

export const generateMetadata = pageTitle('profile');

export default function ProfilePage() {
  return <ProfileView />;
}
