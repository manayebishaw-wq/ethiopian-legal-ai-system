"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Bot,
  Building2,
  CreditCard,
  History,
  LayoutDashboard,
  Search,
  Settings,
  User,
} from "lucide-react";
import { useAuth } from "./Providers";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/search", label: "Search", icon: Search },
  { href: "/dashboard/assistant", label: "AI Assistant", icon: Bot },
  { href: "/dashboard/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/dashboard/history", label: "Search History", icon: History },
  { href: "/dashboard/billing", label: "Plan & Billing", icon: CreditCard },
  { href: "/dashboard/workspace", label: "Team & Enterprise", icon: Building2 },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const path = usePathname();

  if (!auth.ready) {
    return <div className="h-64 shimmer rounded-3xl" />;
  }

  if (!auth.email) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="glass max-w-md rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-navy">Sign in required</h1>
          <p className="text-sm text-navy/65">
            Sign in to view your saved legal documents, search history, AI conversations, and profile settings.
          </p>
          <Link href="/login" className="btn-primary w-full">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="glass h-fit rounded-3xl p-4 space-y-2">
        <div className="px-3 py-2 border-b border-navy/10">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">{auth.role}</p>
          <p className="truncate text-sm font-bold text-navy mt-0.5">{auth.fullName || auth.email}</p>
          <p className="truncate text-xs text-navy/50">{auth.email}</p>
        </div>
        <nav className="space-y-1">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = href === "/dashboard" ? path === "/dashboard" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-navy-solid text-white" : "text-navy/75 hover:bg-navy/8 hover:text-navy"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
