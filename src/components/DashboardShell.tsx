import type { ReactNode } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { UserAccount } from '../types/scholarship';
import { DriveImage } from './DriveMedia';
import { ThemeToggleButton } from '../contexts/ThemeContext';

export interface SidebarNavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  disabled?: boolean;
}

export interface SidebarNavGroup {
  title?: string;
  items: SidebarNavItem[];
}

interface DashboardShellProps {
  user: UserAccount | null;
  profilePhotoUrl?: string | null;
  profilePhotoDriveFileId?: string | null;
  pageTitle: string;
  pageSubtitle?: string;
  breadcrumb?: string;
  activeNavKey: string;
  navGroups: SidebarNavGroup[];
  onSelectNav: (key: string) => void;
  onGoHome: () => void;
  onLogout?: () => void;
  topRightSlot?: ReactNode;
  sidebarExtraSlot?: ReactNode;
  mobileMenuOpen: boolean;
  onSetMobileMenuOpen: (open: boolean) => void;
  children: ReactNode;
}

function getRoleLabel(role: UserAccount['role']) {
  if (role === 'admin') return 'ผู้ดูแลระบบ';
  if (role === 'teacher') return 'อาจารย์ประจำสาขา';
  return 'นักศึกษา';
}

function getInitials(name: string) {
  const cleaned = name.trim();
  if (!cleaned) return 'CM';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function DashboardShell({
  user,
  profilePhotoUrl,
  profilePhotoDriveFileId,
  pageTitle,
  pageSubtitle,
  breadcrumb,
  activeNavKey,
  navGroups,
  onSelectNav,
  onGoHome,
  onLogout,
  topRightSlot,
  sidebarExtraSlot,
  mobileMenuOpen,
  onSetMobileMenuOpen,
  children,
}: DashboardShellProps) {
  const handleSelectItem = (key: string) => {
    onSelectNav(key);
    onSetMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between bg-gradient-to-b from-[#0F295C] via-[#173775] to-[#1E3A8A] dark:from-[#0B1120] dark:via-[#0F172A] dark:to-[#172554] text-white">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Top Brand Lockup -> Clickable to return Home */}
        <div className="border-b border-white/12 px-4 py-4">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              onSetMobileMenuOpen(false);
            }}
            className="group flex w-full items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-[#7DD3FC]"
            title="กลับสู่หน้าหลัก (Dashboard)"
          >
            <span className="inline-flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs transition-transform duration-200 group-hover:scale-[1.03]">
              <img
                src="/assets/aistudio/image_7437b452.png"
                alt="EDU SOCIAL CARE CMRU"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-sm font-bold tracking-tight text-white truncate">
                EDU SOCIAL CARE
              </span>
              <span className="block text-[11px] text-[#BAE6FD] truncate">
                งานทุนการศึกษา &amp; กยศ. มร.ชม.
              </span>
            </span>
          </button>
        </div>

        {/* User Profile Summary Card when logged in */}
        {user && (
          <div className="mx-3 mt-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-xs">
            <div className="flex items-center gap-3">
              {profilePhotoUrl ? (
                <DriveImage
                  src={profilePhotoUrl}
                  driveFileId={profilePhotoDriveFileId || undefined}
                  alt={user.fullName}
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-[#7DD3FC]/80 object-cover bg-white"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#7DD3FC]/70 bg-[#38BDF8] font-display text-sm font-bold text-[#0F172A]">
                  {getInitials(user.fullName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-semibold text-white">
                  {user.fullName}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-md bg-[#38BDF8]/20 px-2 py-0.5 text-[11px] font-medium text-[#BAE6FD]">
                    {getRoleLabel(user.role)}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-sky-100/75 tabular-nums">
                  {user.studentId ? `รหัส ${user.studentId}` : user.username}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav aria-label="เมนูหลักระบบ" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group, idx) => (
            <div key={group.title || `group-${idx}`} className="space-y-1">
              {group.title && (
                <p className="px-3 pb-1 text-[11px] font-medium tracking-wide text-[#BAE6FD]/85 uppercase">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={item.disabled}
                    onClick={() => handleSelectItem(item.key)}
                    className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium whitespace-nowrap transition-all ${
                      active
                        ? 'bg-white text-[#1E3A8A] font-semibold border border-sky-200 shadow-xs dark:bg-[#2563EB] dark:text-white dark:border-sky-400/50'
                        : 'text-sky-50/90 border border-transparent hover:bg-white/12 hover:text-white'
                    } disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-[#2563EB] dark:text-white' : 'text-sky-200/80'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== '' && (
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          active
                            ? 'bg-[#1E3A8A] text-white dark:bg-white dark:text-[#1E3A8A]'
                            : 'bg-white/15 text-white/95'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {sidebarExtraSlot && (
            <div className="border-t border-white/12 pt-3">{sidebarExtraSlot}</div>
          )}

          {user && onLogout && (
            <div className="border-t border-white/12 pt-3">
              <button
                type="button"
                onClick={() => {
                  onSetMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-rose-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Theme Switcher & Institutional Motto Footer */}
      <div className="border-t border-white/12 p-3.5 space-y-2.5">
        <ThemeToggleButton variant="sidebar" />
        <div className="rounded-xl border border-white/12 bg-slate-950/30 p-3 space-y-1">
          <p className="font-display text-xs font-semibold text-[#7DD3FC]">
            Your Education, Our Care.
          </p>
          <p className="text-[11px] leading-relaxed text-sky-100/80">
            สาขาวิชาสังคมศึกษา คณะครุศาสตร์ มหาวิทยาลัยราชภัฏเชียงใหม่
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F8FC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9] print:bg-white print:text-[#0F172A]">
      {/* Fixed Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen border-r border-[#172D6B] dark:border-[#1E293B]">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => onSetMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex w-[264px] max-w-[85vw] flex-col shadow-2xl"
            >
              <button
                type="button"
                onClick={() => onSetMobileMenuOpen(false)}
                aria-label="ปิดเมนู"
                className="absolute right-3 top-3.5 z-20 rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarBody()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Single Unified Top Utility Header */}
        <header className="no-print sticky top-0 z-30 border-b border-[#DCE6F2] bg-white/95 dark:border-[#334155] dark:bg-[#111827]/95 backdrop-blur-md">
          <div className="h-[2px] w-full bg-gradient-to-r from-[#1E3A8A] via-[#38BDF8] to-[#1E3A8A]" />
          <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => onSetMobileMenuOpen(true)}
                aria-label="เปิดเมนูหลัก"
                className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] text-[#1E3A8A] hover:bg-[#E8F1FC] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#7DD3FC] dark:hover:bg-[#273549] transition-colors"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {pageTitle}
                  </h1>
                  {breadcrumb && (
                    <span className="hidden sm:inline text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      · {breadcrumb}
                    </span>
                  )}
                </div>
                {pageSubtitle && (
                  <p className="hidden sm:block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ThemeToggleButton variant="icon" />
              {topRightSlot}
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="dashboard-main-content flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Minimal Footer */}
        <footer className="no-print border-t border-[#DCE6F2] bg-white/80 dark:border-[#334155] dark:bg-[#0F172A]/90 px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span>
              EDU SOCIAL CARE CMRU · งานทุนการศึกษา &amp; กยศ. สาขาวิชาสังคมศึกษา มหาวิทยาลัยราชภัฏเชียงใหม่
            </span>
            <span className="font-display font-medium text-[#1E3A8A] dark:text-[#7DD3FC]">
              Your Education, Our Care.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
