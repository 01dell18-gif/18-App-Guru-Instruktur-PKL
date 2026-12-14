"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  BookOpen,
  KeyRound,
  Settings,
  SlidersHorizontal,
  HelpCircle,
  Globe,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "./BrandImages";

interface TeacherShellProps {
  teacher: {
    name: string;
    nip: string;
    email: string;
    avatarUrl?: string | null;
    role: "ADMIN" | "TEACHER";
    schoolName: string;
  };
  logoUrl?: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/students", label: "Murid & Nilai", icon: Users },
  { href: "/dashboard/dudi", label: "Mitra DUDI & PIN", icon: Building2 },
  { href: "/dashboard/rubrics", label: "Rubric Builder", icon: ClipboardList },
  { href: "/dashboard/modules", label: "Generator Modul", icon: BookOpen },
  { href: "/dashboard/settings", label: "Pengaturan KKM", icon: Settings },
  { href: "/dashboard/profile", label: "Profil Saya", icon: User },
  { href: "/dashboard/guide", label: "Panduan Alur", icon: HelpCircle },
];

export function TeacherShell({
  teacher,
  logoUrl,
  children,
}: TeacherShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const isAdmin = teacher.role === "ADMIN";

  return (
    <div className="min-h-screen bg-app-gradient flex flex-col lg:flex-row">
      {/* Frosted Mobile Topbar with Blue-Green Accent Strip */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md text-ink border-b border-line shadow-2xs">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              logoUrl={logoUrl}
              alt={`Logo ${teacher.schoolName}`}
              sizeClass="w-8 h-8"
              iconClass="w-4 h-4"
            />
            <div className="truncate">
              <p className="text-sm font-bold leading-tight truncate text-brand-950">
                SIM-Nilai PKL
              </p>
              <p className="text-[11px] text-muted truncate">
                Panduan SMK 2026
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-xl border border-line bg-white hover:bg-sky-50 text-ink"
            aria-label="Toggle menu navigasi"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Blue -> White -> Emerald Frosted Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-10 h-screen w-64 bg-sidebar-gradient text-ink flex flex-col border-r border-line shadow-[4px_0_24px_-16px_rgba(3,105,161,0.22)] transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-[3px] w-full bg-accent-strip shrink-0" />
        <div className="px-5 py-5 border-b border-line/80 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
            <BrandLogo
              logoUrl={logoUrl}
              alt={`Logo ${teacher.schoolName}`}
              sizeClass="w-9 h-9"
              iconClass="w-5 h-5"
              className="shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight leading-tight text-brand-950">
                SIM-Nilai PKL
              </p>
              <p className="text-[11px] text-brand-800/80 font-medium truncate">
                Panduan SMK 2026
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-sky-100/70 text-muted"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-5 overflow-y-auto">
          {isAdmin && (
            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-sky-800/75">
                Administrasi Sekolah
              </p>
              <Link
                href="/dashboard/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive("/dashboard/admin", true)
                    ? "bg-brand-gradient text-white font-semibold shadow-sm"
                    : "text-muted hover:bg-white/80 hover:text-brand-950 font-medium"
                }`}
              >
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    isActive("/dashboard/admin", true)
                      ? "text-white"
                      : "text-sky-700"
                  }`}
                />
                <span>Kelola Guru &amp; Rekap</span>
              </Link>
              <Link
                href="/dashboard/admin/ai-settings"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive("/dashboard/admin/ai-settings")
                    ? "bg-brand-gradient text-white font-semibold shadow-sm"
                    : "text-muted hover:bg-white/80 hover:text-brand-950 font-medium"
                }`}
              >
                <KeyRound
                  className={`w-4 h-4 shrink-0 ${
                    isActive("/dashboard/admin/ai-settings")
                      ? "text-white"
                      : "text-sky-700"
                  }`}
                />
                <span>API Key AI</span>
              </Link>
              <Link
                href="/dashboard/admin/system-settings"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive("/dashboard/admin/system-settings")
                    ? "bg-brand-gradient text-white font-semibold shadow-sm"
                    : "text-muted hover:bg-white/80 hover:text-brand-950 font-medium"
                }`}
              >
                <SlidersHorizontal
                  className={`w-4 h-4 shrink-0 ${
                    isActive("/dashboard/admin/system-settings")
                      ? "text-white"
                      : "text-sky-700"
                  }`}
                />
                <span>Pengaturan Sistem</span>
              </Link>
              <Link
                href="/dashboard/admin/portals"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                  isActive("/dashboard/admin/portals")
                    ? "bg-brand-gradient text-white font-semibold shadow-sm"
                    : "text-muted hover:bg-white/80 hover:text-brand-950 font-medium"
                }`}
              >
                <Globe
                  className={`w-4 h-4 shrink-0 ${
                    isActive("/dashboard/admin/portals")
                      ? "text-white"
                      : "text-sky-700"
                  }`}
                />
                <span>Portal Murid &amp; DUDI</span>
              </Link>
            </div>
          )}

          <div className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-teal-800/75">
              {isAdmin ? "Data PKL Semua Guru" : "Portal Guru Pembimbing"}
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                    active
                      ? "bg-brand-gradient text-white font-semibold shadow-sm"
                      : "text-muted hover:bg-white/85 hover:text-brand-950 font-medium"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-white" : "text-brand-700"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-line/80 bg-gradient-to-br from-sky-50/75 via-white/90 to-emerald-50/85">
          <Link
            href="/dashboard/profile"
            onClick={() => setMobileOpen(false)}
            className="mb-3 flex items-center gap-2.5 rounded-xl p-1.5 -m-1.5 hover:bg-white/80 transition-colors"
            title="Buka Profil Saya"
          >
            {teacher.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={teacher.avatarUrl}
                alt={`Foto ${teacher.name}`}
                className="w-9 h-9 rounded-xl object-cover border border-line shrink-0 bg-white"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-brand-gradient text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                {teacher.name.trim().charAt(0).toUpperCase() || "G"}
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isAdmin
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "bg-emerald-50 border border-emerald-200 text-emerald-900"
                }`}
              >
                {isAdmin ? "Admin · Akses Penuh" : "Guru Pembimbing"}
              </span>
              <p className="text-xs font-bold text-brand-950 truncate">
                {teacher.name}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-line bg-white/95 hover:bg-sky-50 hover:border-sky-300 text-brand-950 transition-colors disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5 text-brand-700" />
            {loggingOut ? "Keluar..." : "Keluar Sesi"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-7 lg:py-9">
          {children}
        </div>
      </main>
    </div>
  );
}
