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
  contentMaxWidth?: 'default' | 'wide';
  children: ReactNode;
}

function getRoleLabel(role: UserAccount['role']) {
  if (role === 'admin') return 'ผู้ดูแลระบบ';
  if (role === 'teacher') return 'อาจารย์ประจำสาขา';
  return 'นักศึกษา';
}

function getInitials(name: string) {
  const cleaned = name.trim();
  if (!cleaned) return 'นศ';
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
  contentMaxWidth = 'default',
  children,
}: DashboardShellProps) {
  const handleSelectItem = (key: string) => {
    onSelectNav(key);
    onSetMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9]">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Clean Minimal Brand Header */}
        <div className="border-b border-[#F1F5F9] dark:border-[#1E293B] px-4 py-4">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              onSetMobileMenuOpen(false);
            }}
            className="group flex w-full items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            title="กลับสู่หน้าหลัก"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DCE6F2] dark:border-[#334155] bg-white p-1.5 shadow-2xs transition-transform duration-200 group-hover:scale-[1.03]">
              <img
                src="/assets/aistudio/image_7437b452.png"
                alt="ระบบทุนการศึกษา สาขาวิชาสังคมศึกษา"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain rounded-full"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[13px] font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] truncate">
                ระบบทุนการศึกษา
              </span>
              <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                สาขาวิชาสังคมศึกษา
              </span>
            </span>
          </button>
        </div>

        {/* Clean Unboxed User Identity Row */}
        {user && (
          <div className="border-b border-[#F1F5F9] dark:border-[#1E293B] px-4 py-3.5">
            <div className="flex items-center gap-3">
              {profilePhotoUrl ? (
                <DriveImage
                  src={profilePhotoUrl}
                  driveFileId={profilePhotoDriveFileId || undefined}
                  alt={user.fullName}
                  className="h-9 w-9 shrink-0 rounded-full border border-[#DCE6F2] dark:border-[#334155] object-cover bg-white"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] dark:bg-[#172554] font-display text-xs font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                  {getInitials(user.fullName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {user.fullName}
                </p>
                <p className="truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {getRoleLabel(user.role)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Flat Airy Navigation List */}
        <nav aria-label="เมนูหลักระบบ" className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {navGroups.map((group, idx) => (
            <div
              key={group.title || `group-${idx}`}
              className={`space-y-1 ${
                idx > 0 ? 'border-t border-[#F1F5F9] dark:border-[#1E293B] pt-3' : ''
              }`}
            >
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={item.disabled}
                    onClick={() => handleSelectItem(item.key)}
                    className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#EEF4FF] text-[#1D4ED8] font-semibold dark:bg-[#1E293B] dark:text-[#7DD3FC]'
                        : 'text-[#334155] font-medium hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/60 dark:hover:text-[#F1F5F9]'
                    } disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active
                            ? 'text-[#2563EB] dark:text-[#7DD3FC]'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== '' && (
                      <span
                        className={`shrink-0 text-[11px] font-medium tabular-nums ${
                          active
                            ? 'text-[#1D4ED8] dark:text-[#7DD3FC]'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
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
            <div className="border-t border-[#F1F5F9] dark:border-[#1E293B] pt-3">
              {sidebarExtraSlot}
            </div>
          )}
        </nav>
      </div>

      {/* Minimal Bottom Controls: Theme Toggle + Logout */}
      <div className="border-t border-[#F1F5F9] dark:border-[#1E293B] p-3 space-y-1">
        <ThemeToggleButton variant="sidebar-flat" />
        {user && onLogout && (
          <button
            type="button"
            onClick={() => {
              onSetMobileMenuOpen(false);
              onLogout();
            }}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </button>
        )}
      </div>
    </div>
  );

  const containerMaxClass =
    contentMaxWidth === 'wide' ? 'max-w-[1260px]' : 'max-w-[960px]';

  return (
    <div className="flex min-h-screen bg-[#F6F9FD] bg-[radial-gradient(circle_at_55%_25%,rgba(59,130,246,0.09),rgba(147,197,253,0.03)_45%,transparent_72%)] text-[#0F172A] dark:bg-[#0B1120] dark:bg-[radial-gradient(circle_at_55%_25%,rgba(37,99,235,0.12),transparent_68%)] dark:text-[#F1F5F9] print:bg-white print:text-[#0F172A]">
      {/* Fixed Crisp White Left Sidebar */}
      <aside className="no-print hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen border-r border-[#E8EFF8] dark:border-[#1E293B]">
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
              transition={{ duration: 0.12 }}
              onClick={() => onSetMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/45"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex w-[256px] max-w-[85vw] flex-col shadow-xl border-r border-[#E8EFF8] dark:border-[#1E293B]"
            >
              <button
                type="button"
                onClick={() => onSetMobileMenuOpen(false)}
                aria-label="ปิดเมนู"
                className="absolute right-3 top-3.5 z-20 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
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
        {/* Compact Mobile-Only Top Bar (under 15% mobile height) */}
        <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E8EFF8] bg-white/95 dark:border-[#1E293B] dark:bg-[#0F172A]/95 backdrop-blur-md px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSetMobileMenuOpen(true)}
              aria-label="เปิดเมนูหลัก"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6F2] bg-[#F8FAFC] text-[#1E3A8A] hover:bg-[#EFF6FF] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#7DD3FC] transition-colors"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {pageTitle}
            </span>
          </div>
          <ThemeToggleButton variant="icon" />
        </header>

        {/* Airy Workspace Canvas */}
        <main className="dashboard-main-content flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-9">
          <div className={`mx-auto w-full ${containerMaxClass} space-y-6`}>
            {/* Clean Inline Page Header */}
            <div className="no-print flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  {pageTitle}
                </h1>
                {(pageSubtitle || breadcrumb) && (
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
                    {pageSubtitle || breadcrumb}
                  </p>
                )}
              </div>
              {topRightSlot && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {topRightSlot}
                </div>
              )}
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
