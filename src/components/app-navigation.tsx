import { auth } from "@/auth";
import { AppNavigationClient } from "@/components/app-navigation-client";
import { getNotificationSnapshot } from "@/lib/notifications";
import { getWebPushConfiguration } from "@/lib/web-push";

export async function AppNavigation() {
  const session = await auth();
  const notificationSnapshot = session?.user
    ? await getNotificationSnapshot(session.user.id)
    : null;
  const pushPublicKey = getWebPushConfiguration()?.publicKey ?? null;

  return (
    <AppNavigationClient
      notificationSnapshot={notificationSnapshot}
      pushPublicKey={pushPublicKey}
    />
  );
}
