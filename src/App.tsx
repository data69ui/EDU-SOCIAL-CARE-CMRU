import { Suspense, lazy, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { api } from './services/api';
import { getPendingSyncCount } from './services/googleSheetsDb';
import type { StudentFullRecord, UserAccount } from './types/scholarship';
import { LoginPortal } from './components/LoginPortal';
import type { StudentSectionKey } from './components/StudentDashboard';
import type { StaffSectionKey } from './components/StaffDashboard';
import { ThemeProvider } from './contexts/ThemeContext';
import { SaveSuccessProvider } from './contexts/SaveSuccessContext';
import { ImageLightboxProvider } from './contexts/ImageLightboxContext';

const StudentDashboard = lazy(() =>
  import('./components/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const StaffDashboard = lazy(() =>
  import('./components/StaffDashboard').then((m) => ({ default: m.StaffDashboard }))
);
const ChangePasswordPanel = lazy(() =>
  import('./components/ChangePasswordPanel').then((m) => ({ default: m.ChangePasswordPanel }))
);

function RouteLoadingFallback({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-24 text-center space-y-3">
      <div className="mx-auto h-9 w-9 rounded-full border-2 border-[#7DD3FC] border-t-[#1E3A8A] dark:border-t-[#38BDF8] animate-spin" />
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{label}</p>
    </div>
  );
}

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [adminInitialized, setAdminInitialized] = useState(false);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [studentBundle, setStudentBundle] = useState<StudentFullRecord | null>(null);
  const [teacherNames, setTeacherNames] = useState<string[]>([]);
  const [studentSection, setStudentSection] = useState<StudentSectionKey>('home');
  const [staffSection, setStaffSection] = useState<StaffSectionKey>('home');
  const [authError, setAuthError] = useState<string | null>(null);
  const [initialPasswordBanner, setInitialPasswordBanner] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  const loadStudentData = async () => {
    const res = await api.getMyStudentBundle();
    setStudentBundle(res.bundle);
    setTeacherNames(res.teacherNames || []);
  };

  const bootstrapSession = async () => {
    setInitializing(true);
    setBootError(null);
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const loadedState = await api.loadAllDatabase(true);
        const { adminInitialized: isInit, user: meUser } =
          api.getCachedAuthAndMeFromState(loadedState);
        setAdminInitialized(isInit);
        if (meUser) {
          setUser(meUser);
          if (meUser.role === 'student' && !meUser.mustChangePassword) {
            await loadStudentData();
          }
        }
        setInitializing(false);
        return;
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 300 : 800));
        }
      }
    }
    setBootError(
      (lastError as Error)?.message ||
        'ไม่สามารถเชื่อมต่อฐานข้อมูล Google Sheets ได้ชั่วคราว กรุณากดลองใหม่อีกครั้ง'
    );
    setInitializing(false);
  };

  useEffect(() => {
    void bootstrapSession();
  }, []);

  // Preload dashboard bundles in idle time after initial render so login feels instant
  useEffect(() => {
    if (initializing || typeof window === 'undefined') return;
    const preload = () => {
      void import('./components/StudentDashboard');
      void import('./components/StaffDashboard');
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (h: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(preload);
      return () => {
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(id);
        }
      };
    }
    const timer = globalThis.setTimeout(preload, 80);
    return () => globalThis.clearTimeout(timer);
  }, [initializing]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (getPendingSyncCount() > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const handleAuthenticated = async (authedUser: UserAccount) => {
    setAuthError(null);
    setInitialPasswordBanner(null);
    setUser(authedUser);
    setStudentSection('home');
    setStaffSection('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (authedUser.role === 'student') {
      if (authedUser.mustChangePassword) {
        setStudentBundle(null);
        return;
      }
      try {
        await loadStudentData();
      } catch (err) {
        setAuthError((err as Error).message);
        setUser(null);
      }
    } else {
      setStudentBundle(null);
      setTeacherNames([]);
    }
  };

  const handleForcedPasswordChanged = async (updatedUser: UserAccount, message: string) => {
    setUser(updatedUser);
    setInitialPasswordBanner(message);
    setStudentSection('home');
    try {
      await loadStudentData();
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const refreshAuthStatus = () => {
    api
      .getAuthStatus()
      .then((res) => setAdminInitialized(res.adminInitialized))
      .catch(() => {});
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    setStudentBundle(null);
    setTeacherNames([]);
    setStudentSection('home');
    setStaffSection('home');
    refreshAuthStatus();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleDeleteOwnAccount = async () => {
    await api.deleteMyAccount();
    setUser(null);
    setStudentBundle(null);
    setTeacherNames([]);
    setStudentSection('home');
    setStaffSection('home');
    refreshAuthStatus();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <ThemeProvider>
      <SaveSuccessProvider>
        <ImageLightboxProvider>
          <MotionConfig reducedMotion="user">
            <div className="min-h-screen bg-[#F4F8FC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9] transition-colors duration-200">
              {initializing ? (
                <RouteLoadingFallback label="กำลังโหลดระบบ EDU SOCIAL CARE CMRU..." />
              ) : bootError ? (
                <div className="mx-auto max-w-[640px] px-6 py-24 text-center space-y-4">
                  <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 p-6 space-y-3">
                    <p className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#7DD3FC]">
                      การเชื่อมต่อเซิร์ฟเวอร์สะดุดชั่วคราว
                    </p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{bootError}</p>
                    <button
                      type="button"
                      onClick={() => void bootstrapSession()}
                      className="inline-flex items-center justify-center rounded-xl bg-[#1E3A8A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#172554] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] transition-colors"
                    >
                      เชื่อมต่อใหม่
                    </button>
                  </div>
                </div>
              ) : !user ? (
                <div className="min-h-screen flex flex-col bg-[#F4F8FC] dark:bg-[#0B1120]">
                  {authError && (
                    <div role="alert" className="mx-auto mt-4 w-full max-w-[520px] px-4">
                      <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#3A1519] dark:text-[#FCA5A5]">
                        {authError}
                      </div>
                    </div>
                  )}
                  <div className="flex-1 flex flex-col">
                    <LoginPortal
                      adminInitialized={adminInitialized}
                      onAuthenticated={handleAuthenticated}
                      onAdminInitialized={() => setAdminInitialized(true)}
                    />
                  </div>
                </div>
              ) : user.role === 'student' ? (
                user.mustChangePassword ? (
                  <Suspense fallback={<RouteLoadingFallback label="กำลังเปิดหน้าตั้งรหัสผ่านใหม่..." />}>
                    <ChangePasswordPanel
                      mode="forced"
                      user={user}
                      onPasswordChanged={handleForcedPasswordChanged}
                      onLogout={handleLogout}
                    />
                  </Suspense>
                ) : studentBundle ? (
                  <Suspense fallback={<RouteLoadingFallback label="กำลังโหลดพอร์ทัลนักศึกษา..." />}>
                    <StudentDashboard
                      bundle={studentBundle}
                      teacherNames={teacherNames}
                      activeSection={studentSection}
                      onSelectSection={(sec) => {
                        setStudentSection(sec);
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      onUpdateBundle={(next) => {
                        setStudentBundle(next);
                        setUser(next.user);
                      }}
                      onLogout={handleLogout}
                      onDeleteAccount={handleDeleteOwnAccount}
                      statusBanner={initialPasswordBanner}
                      onDismissStatusBanner={() => setInitialPasswordBanner(null)}
                    />
                  </Suspense>
                ) : (
                  <RouteLoadingFallback label="กำลังโหลดข้อมูลนักศึกษา..." />
                )
              ) : (
                <Suspense fallback={<RouteLoadingFallback label="กำลังโหลดพอร์ทัลอาจารย์และผู้ดูแลระบบ..." />}>
                  <StaffDashboard
                    currentUser={user}
                    activeSection={staffSection}
                    onSelectSection={setStaffSection}
                    onLogout={handleLogout}
                  />
                </Suspense>
              )}
            </div>
          </MotionConfig>
        </ImageLightboxProvider>
      </SaveSuccessProvider>
    </ThemeProvider>
  );
}
