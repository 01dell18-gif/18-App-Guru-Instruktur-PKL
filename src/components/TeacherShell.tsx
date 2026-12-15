"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
  Briefcase,
  ChevronDown,
  Database,
} from "lucide-react";
import { BrandLogo } from "./BrandImages";
import {
  MobileBottomNav,
  MobileMorphSheet,
  type MobileNavActionItem,
} from "./MobileBottomNav";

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

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

function isRouteActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function findGroupForPath(pathname: string, groups: NavGroup[]): string | null {
  for (const g of groups) {
    if (g.items.some((item) => isRouteActive(pathname, item.href, item.exact))) {
      return g.id;
    }
  }
  return null;
}

export function TeacherShell({
  teacher,
  logoUrl,
  children,
}: TeacherShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = teacher.role === "ADMIN";

  const navGroups = useMemo<NavGroup[]>(() => {
    const pklItems: NavItem[] = [
      { href: "/dashboard/students", label: "Data Murid & Nilai", icon: Users },
      { href: "/dashboard/dudi", label: "Mitra DUDI & PIN", icon: Building2 },
    ];
    if (!isAdmin) {
      pklItems.push({
        href: "/dashboard/portals",
        label: "Akun Portal Murid & DUDI",
        icon: Globe,
      });
    }

    const groups: NavGroup[] = [
      {
        id: "pkl",
        label: "Data & Penilaian PKL",
        icon: Briefcase,
        items: pklItems,
      },
      {
        id: "kurikulum",
        label: "Rubrik & Modul Ajar",
        icon: BookOpen,
        items: [
          {
            href: "/dashboard/rubrics",
            label: "Tujuan & Rubrik PKL",
            icon: ClipboardList,
          },
          {
            href: "/dashboard/modules",
            label: "Modul Ajar PKL",
            icon: BookOpen,
          },
        ],
      },
    ];

    if (isAdmin) {
      groups.push({
        id: "database",
        label: "Database",
        icon: Database,
        items: [
          {
            href: "/dashboard/admin/database/students",
            label: "Data Murid",
            icon: Users,
          },
          {
            href: "/dashboard/admin/database/teachers",
            label: "Data Guru",
            icon: User,
          },
          {
            href: "/dashboard/admin/database/dudi",
            label: "Data Dudi",
            icon: Building2,
          },
        ],
      });
      groups.push({
        id: "admin",
        label: "Kelola Sekolah",
        icon: ShieldCheck,
        items: [
          {
            href: "/dashboard/admin",
            label: "Akun Guru & Rekap",
            icon: ShieldCheck,
            exact: true,
          },
          {
            href: "/dashboard/admin/portals",
            label: "Akun Portal Murid & DUDI",
            icon: Globe,
          },
          {
            href: "/dashboard/admin/ai-settings",
            label: "Kunci API AI (Gemini)",
            icon: KeyRound,
          },
          {
            href: "/dashboard/admin/system-settings",
            label: "Pengaturan Sekolah",
            icon: SlidersHorizontal,
          },
        ],
      });
    }

    groups.push({
      id: "pengaturan",
      label: "Pengaturan & Bantuan",
      icon: Settings,
      items: [
        { href: "/dashboard/settings", label: "Aturan Nilai & KKM", icon: Settings },
        { href: "/dashboard/profile", label: "Profil & TTD Saya", icon: User },
        { href: "/dashboard/guide", label: "Panduan Penggunaan", icon: HelpCircle },
      ],
    });

    return groups;
  }, [isAdmin]);

  const [openGroup, setOpenGroup] = useState<string | null>(() =>
    findGroupForPath(pathname, navGroups)
  );

  // Saat berpindah rute, buka otomatis grup yang aktif (dan tutup grup lainnya)
  useEffect(() => {
    const matched = findGroupForPath(pathname, navGroups);
    if (matched) {
      setOpenGroup(matched);
    }
  }, [pathname, navGroups]);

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

  function toggleGroup(groupId: string) {
    setOpenGroup((prev) => (prev === groupId ? null : groupId));
  }

  const dashboardActive = isRouteActive(pathname, "/dashboard", true);

  const mobileBottomItems = useMemo<MobileNavActionItem[]>(() => {
    if (isAdmin) {
      return [
        {
          id: "home",
          label: "Beranda",
          icon: LayoutDashboard,
          href: "/dashboard",
          active: dashboardActive,
        },
        {
          id: "teachers",
          label: "Guru",
          icon: ShieldCheck,
          href: "/dashboard/admin",
          active: isRouteActive(pathname, "/dashboard/admin", true),
        },
        {
          id: "database",
          label: "Database",
          icon: Database,
          href: "/dashboard/admin/database/students",
          active: pathname.startsWith("/dashboard/admin/database"),
        },
        {
          id: "portals",
          label: "Portal",
          icon: Globe,
          href: "/dashboard/admin/portals",
          active: isRouteActive(pathname, "/dashboard/admin/portals"),
        },
        {
          id: "more",
          label: "Menu",
          icon: Menu,
          active: mobileSheetOpen,
          onClick: () => setMobileSheetOpen(true),
        },
      ];
    }

    return [
      {
        id: "home",
        label: "Beranda",
        icon: LayoutDashboard,
        href: "/dashboard",
        active: dashboardActive,
      },
      {
        id: "students",
        label: "Murid",
        icon: Users,
        href: "/dashboard/students",
        active: isRouteActive(pathname, "/dashboard/students"),
      },
      {
        id: "dudi",
        label: "DUDI",
        icon: Building2,
        href: "/dashboard/dudi",
        active: isRouteActive(pathname, "/dashboard/dudi"),
      },
      {
        id: "rubrics",
        label: "Rubrik",
        icon: ClipboardList,
        href: "/dashboard/rubrics",
        active: isRouteActive(pathname, "/dashboard/rubrics"),
      },
      {
        id: "more",
        label: "Menu",
        icon: Menu,
        active: mobileSheetOpen,
        onClick: () => setMobileSheetOpen(true),
      },
    ];
  }, [isAdmin, pathname, dashboardActive, mobileSheetOpen]);

  return (
    <div className="min-h-screen bg-app-gradient flex flex-col lg:flex-row">
      {/* Flat Minimalist Mobile Topbar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white text-ink border-b border-line">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              logoUrl={logoUrl}
              alt={`Logo ${teacher.schoolName}`}
              sizeClass="w-8 h-8"
              iconClass="w-4 h-4"
            />
            <div className="truncate">
              <p className="text-sm font-extrabold leading-tight truncate text-brand-950">
                SIM-Nilai PKL
              </p>
              <p className="text-[10.5px] font-medium text-muted truncate">
                {isAdmin ? "Administrator Sekolah" : "Guru Pembimbing"}
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/dashboard/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas hover:bg-sky-50 px-2 py-1.5 morph-btn"
              title="Profil Saya"
              aria-label="Buka Profil Saya"
            >
              {teacher.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={teacher.avatarUrl}
                  alt={teacher.name}
                  className="w-6 h-6 rounded-lg object-cover border border-line bg-white"
                />
              ) : (
                <span className="w-6 h-6 rounded-lg bg-brand-gradient text-white flex items-center justify-center text-[11px] font-extrabold">
                  {teacher.name.trim().charAt(0).toUpperCase() || "G"}
                </span>
              )}
              <span className="hidden xs:inline text-xs font-bold text-brand-950 max-w-[96px] truncate">
                {teacher.name.split(" ")[0]}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="p-2 rounded-xl border border-line bg-white hover:bg-sky-50 text-ink morph-btn"
              aria-label="Buka semua menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/35"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Flat Minimalist Blue -> White -> Emerald Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-10 h-screen w-64 bg-sidebar-gradient text-ink flex flex-col border-r border-line transition-transform duration-200 ${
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

        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">
          {/* Menu Utama Pertama: Tetap Dashboard */}
          <Link
            href="/dashboard"
            onClick={() => {
              setMobileOpen(false);
              setOpenGroup(null);
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
              dashboardActive
                ? "bg-brand-gradient text-white font-semibold shadow-sm"
                : "text-ink hover:bg-white/85 hover:text-brand-950 font-semibold border border-transparent hover:border-line/70"
            }`}
          >
            <LayoutDashboard
              className={`w-4 h-4 shrink-0 ${
                dashboardActive ? "text-white" : "text-brand-700"
              }`}
            />
            <span>Dashboard</span>
          </Link>

          {/* Grup Accordion Mutual-Exclusion */}
          <div className="pt-1 space-y-1.5">
            {navGroups.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = openGroup === group.id;
              const hasActiveChild = group.items.some((item) =>
                isRouteActive(pathname, item.href, item.exact)
              );

              return (
                <div
                  key={group.id}
                  className={`rounded-xl border transition-colors ${
                    isOpen || hasActiveChild
                      ? "bg-white/65 border-sky-200/75 shadow-2xs"
                      : "border-transparent hover:bg-white/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={isOpen}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[12.5px] transition-all ${
                      hasActiveChild
                        ? "text-brand-950 font-bold"
                        : "text-ink font-semibold hover:text-brand-950"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <GroupIcon
                        className={`w-4 h-4 shrink-0 ${
                          hasActiveChild ? "text-teal-700" : "text-sky-700"
                        }`}
                      />
                      <span className="truncate">{group.label}</span>
                      {hasActiveChild && !isOpen && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                          title="Menu aktif di dalam grup ini"
                        />
                      )}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-muted transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-brand-700" : ""
                      }`}
                    />
                  </button>

                  <div className="morph-accordion" data-open={isOpen ? "true" : "false"}>
                    <div>
                      <div className="px-2 pb-2 pt-0.5 ml-3 pl-2.5 border-l-2 border-sky-200/80 space-y-1">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon;
                          const active = isRouteActive(
                            pathname,
                            item.href,
                            item.exact
                          );
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] morph-pill ${
                                active
                                  ? "bg-brand-gradient text-white font-semibold"
                                  : "text-muted hover:bg-white hover:text-brand-950 font-medium"
                              }`}
                            >
                              <ItemIcon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  active ? "text-white" : "text-brand-700"
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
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
                {isAdmin ? "Administrator Sekolah" : "Guru Pembimbing"}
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
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white hover:bg-sky-50 px-3 py-2 text-xs font-semibold text-ink transition-colors disabled:opacity-60 shadow-2xs"
          >
            <LogOut className="w-3.5 h-3.5 text-brand-700" />
            {loggingOut ? "Keluar..." : "Keluar Sesi"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 min-w-0 w-full p-3.5 sm:p-6 lg:p-7 pb-24 lg:pb-7">
          <div key={pathname} className="morph-view">
            {children}
          </div>
        </main>
      </div>

      {/* Flat Morph Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        items={mobileBottomItems}
        ariaLabel={
          isAdmin ? "Navigasi bawah Administrator" : "Navigasi bawah Guru Pembimbing"
        }
      />

      {/* Mobile Morph Menu Sheet (Seluruh Menu & Keluar Sesi) */}
      <MobileMorphSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        title={isAdmin ? "Menu Administrator Sekolah" : "Menu Guru Pembimbing"}
        subtitle={teacher.name}
      >
        <div className="space-y-4">
          <Link
            href="/dashboard"
            onClick={() => setMobileSheetOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs font-bold morph-btn ${
              dashboardActive
                ? "bg-brand-gradient text-white border-transparent"
                : "bg-canvas text-brand-950 border-line"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Dashboard Utama</span>
          </Link>

          {navGroups.map((group) => {
            const GroupIcon = group.icon;
            return (
              <div key={group.id} className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5 px-1">
                  <GroupIcon className="w-3.5 h-3.5 text-brand-700" />
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    const active = isRouteActive(
                      pathname,
                      item.href,
                      item.exact
                    );
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileSheetOpen(false)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs morph-btn ${
                          active
                            ? "bg-sky-50 border-sky-300 text-brand-950 font-bold"
                            : "bg-white border-line text-ink hover:bg-canvas font-semibold"
                        }`}
                      >
                        <ItemIcon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-brand-800" : "text-brand-700"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="pt-2 border-t border-line flex items-center justify-between gap-3">
            <Link
              href="/dashboard/profile"
              onClick={() => setMobileSheetOpen(false)}
              className="flex-1 flex items-center gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-bold text-brand-950 morph-btn"
            >
              <User className="w-4 h-4 text-brand-700 shrink-0" />
              <span className="truncate">Profil &amp; TTD Saya</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileSheetOpen(false);
                handleLogout();
              }}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3.5 py-2 text-xs font-bold text-red-800 morph-btn shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {loggingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </div>
      </MobileMorphSheet>
    </div>
  );
}
