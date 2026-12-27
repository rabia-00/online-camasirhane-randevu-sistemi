"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  LayoutDashboard,
  LogIn,
  CalendarDays,
  ClipboardList,
  UserPlus,
  WashingMachine,
  Wrench,
} from "lucide-react";

import { NotificationCenter } from "@/components/notification-center";
import { cn } from "@/lib/utils";
import type { getNotificationSnapshot } from "@/lib/notifications";

const links = [
  { href: "/", label: "Ana sayfa", Icon: House },
  { href: "/login", label: "Giriş yap", Icon: LogIn },
  { href: "/register", label: "Kayıt ol", Icon: UserPlus },
  { href: "/dashboard", label: "Panel", Icon: LayoutDashboard },
  { href: "/reservations", label: "Randevu", Icon: CalendarDays },
  { href: "/my-reservations", label: "Randevularım", Icon: ClipboardList },
  { href: "/machines", label: "Makineler", Icon: WashingMachine },
  { href: "/maintenance", label: "Arıza bildir", Icon: Wrench },
];

type NotificationSnapshot = Awaited<ReturnType<typeof getNotificationSnapshot>>;

function isCurrentPath(pathname: string, href: string) {
  return href === "/"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNavigationClient({
  notificationSnapshot,
  pushPublicKey,
}: {
  notificationSnapshot: NotificationSnapshot | null;
  pushPublicKey: string | null;
}) {
  const pathname = usePathname();

  return (
    <>
      <header className="border-b bg-background/95">
        <nav
          aria-label="Ana gezinme"
          className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:h-16 md:px-6"
        >
          <Link
            className="inline-flex items-center gap-2 font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/"
          >
            <WashingMachine
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-primary"
            />
            <span className="hidden sm:inline">Çamaşırhane Randevu</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 md:flex">
              {links.map(({ href, label }) => {
                const active = isCurrentPath(pathname, href);
                return (
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active && "bg-accent text-accent-foreground",
                    )}
                    href={href}
                    key={href}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
            {notificationSnapshot && (
              <NotificationCenter
                pushPublicKey={pushPublicKey}
                snapshot={notificationSnapshot}
              />
            )}
          </div>
        </nav>
      </header>

      <nav
        aria-label="Alt gezinme"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-7">
          {links.map(({ href, label, Icon }) => {
            const active = isCurrentPath(pathname, href);
            return (
              <li key={href}>
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    active && "text-primary",
                  )}
                  href={href}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
