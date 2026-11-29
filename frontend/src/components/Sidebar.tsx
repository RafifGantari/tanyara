"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PlusCircle, LogOut } from "lucide-react";
import { Logo } from "@/components/Brand";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

export function Sidebar() {
  const pathname = usePathname();
  const [orgName, setOrgName] = useState<string>("Memuat...");

  useEffect(() => {
    let isMounted = true;
    async function loadOrg() {
      try {
        const orgs = await api.listOrganizations();
        if (isMounted && orgs && orgs.length > 0) {
          setOrgName(orgs[0].name);
        } else if (isMounted) {
          setOrgName("Bisnis Saya");
        }
      } catch {
        if (isMounted) setOrgName("Bisnis Saya");
      }
    }
    loadOrg();
    return () => {
      isMounted = false;
    };
  }, []);

  const navigation = [
    { name: "Ringkasan", href: "/dashboard", icon: LayoutDashboard },
    { name: "Buat Chatbot Baru", href: "/dashboard/chatbots/new", icon: PlusCircle },
  ];

  return (
    <aside className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-b-0 lg:border-r">
      <div className="flex min-w-0 items-center px-4 pt-2 lg:border-b lg:border-slate-100 lg:p-6">
        <Link href="/dashboard" className="inline-flex min-h-11 flex-col justify-center gap-1" aria-label="Dashboard TanyaRa">
          <Logo className="h-auto w-28 lg:w-[140px]" />
          <span className="hidden text-[10px] text-primary-700 font-semibold tracking-wider uppercase lg:block">
            Dashboard
          </span>
        </Link>
      </div>

      <div className="min-w-0 max-w-[46vw] px-4 pt-2 text-right lg:max-w-none lg:border-b lg:border-slate-100 lg:bg-slate-50 lg:py-3 lg:text-left">
        <span className="block text-[11px] font-medium text-slate-500 lg:text-xs">Organisasi Anda</span>
        <span className="block truncate text-xs font-semibold text-slate-800 lg:text-sm" title={orgName}>{orgName}</span>
      </div>

      <nav aria-label="Navigasi dashboard" className="flex min-w-0 flex-wrap gap-1 pb-2 pl-4 pt-1 lg:flex-1 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:p-4">
        <div className="hidden px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 lg:block">
          Menu Utama
        </div>
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors lg:min-h-0 lg:gap-3 lg:px-3 lg:text-sm",
                isActive
                  ? "bg-primary-50 text-primary-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-600" : "text-slate-400")} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="self-end pb-2 pr-4 lg:self-auto lg:border-t lg:border-slate-100 lg:p-4">
        <Link
          href="/"
          aria-label="Kembali ke Beranda"
          className="flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:min-h-0 lg:justify-start"
        >
          <LogOut className="w-4 h-4 text-slate-400" />
          <span className="hidden lg:inline">Kembali ke Beranda</span>
        </Link>
      </div>
    </aside>
  );
}
