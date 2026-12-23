import { auth } from "@/auth";
import { AppNavigationClient } from "@/components/app-navigation-client";
import { getNotificationSnapshot } from "@/lib/notifications";

export async function AppNavigation() {
  const session = await auth();
  const notificationSnapshot = session?.user
    ? await getNotificationSnapshot(session.user.id)
    : null;

  return <AppNavigationClient notificationSnapshot={notificationSnapshot} />;
}
