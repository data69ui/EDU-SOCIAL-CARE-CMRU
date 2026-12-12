import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ThemeToggleButton } from '../contexts/ThemeContext';
import { api } from '../services/api';
import type { AcademicYear, UserAccount, UserRole, YearLevel } from '../types/scholarship';
import {
  ACADEMIC_YEARS,
  YEAR_LEVELS,
  evaluateAdminSetupPassword,
  generateVerificationCode,
  MIN_ADMIN_PASSWORD_LENGTH,
  validateAdminSetupPayload,
  validateStudentId,
  validateStudentRegistrationPayload,
  verifyVerificationCode,
} from '../utils/scholarshipLogic';

interface LoginPortalProps {
  adminInitialized: boolean;
  initialRole?: UserRole;
  initialStudentMode?: 'login' | 'register';
  onAuthenticated: (user: UserAccount) => void;
  onAdminInitialized: () => void;
}

export function LoginPortal({
  adminInitialized,
  initialRole = 'student',
  initialStudentMode = 'login',
  onAuthenticated,
  onAdminInitialized,
}: LoginPortalProps) {
  const [activeRole, setActiveRole] = useState<UserRole>(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // Student 2-step login states (Step 1: Student ID -> Step 2: Password)
  const [studentMode, setStudentMode] = useState<'login' | 'register'>(
    initialStudentMode
  );
  const [studentStep, setStudentStep] = useState<'id' | 'password'>('id');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentPasswordInput, setStudentPasswordInput] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);
  const studentPasswordRef = useRef<HTMLInputElement>(null);

  // Student registration states
  const [regStudentId, setRegStudentId] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regYearLevel, setRegYearLevel] = useState<YearLevel>('ปี 1');
  const [regAcademicYear, setRegAcademicYear] = useState<AcademicYear>('2569');

  // Teacher states
  const [teacherMode, setTeacherMode] = useState<'login' | 'register'>('login');
  const [teacherUsername, setTeacherUsername] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherFullName, setTeacherFullName] = useState('');
  const [showTeacherPassword, setShowTeacherPassword] = useState(false);

  // Admin states
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showAdminConfirmPassword, setShowAdminConfirmPassword] = useState(false);

  // 5-digit numeric verification challenge
  const [captchaCode, setCaptchaCode] = useState(() => generateVerificationCode(5));
  const [captchaInput, setCaptchaInput] = useState('');

  const refreshCaptcha = () => {
    setCaptchaCode(generateVerificationCode(5));
    setCaptchaInput('');
  };

  useEffect(() => {
    setActiveRole(initialRole);
    if (initialStudentMode) {
      setStudentMode(initialStudentMode);
    }
    setStudentStep('id');
    setError(null);
    setShowForgotHelp(false);
    refreshCaptcha();
  }, [initialRole, initialStudentMode]);

  useEffect(() => {
    setError(null);
    refreshCaptcha();
  }, [adminInitialized]);

  const validateCaptchaOrError = (): boolean => {
    if (!verifyVerificationCode(captchaInput, captchaCode)) {
      setError('รหัสยืนยันตัวตน 5 หลักไม่ถูกต้อง กรุณากรอกใหม่อีกครั้ง');
      refreshCaptcha();
      return false;
    }
    return true;
  };

  const handleStudentIdNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateStudentId(studentIdInput);
    if (!check.valid) {
      setError(check.error || 'กรุณากรอกรหัสนักศึกษา 8 หลักให้ถูกต้อง');
      return;
    }
    setStudentIdInput(check.normalized);
    setStudentStep('password');
    setShowForgotHelp(false);
    requestAnimationFrame(() => {
      studentPasswordRef.current?.focus();
    });
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateStudentId(studentIdInput);
    if (!check.valid) {
      setError(check.error || 'กรุณากรอกรหัสนักศึกษาให้ถูกต้อง');
      setStudentStep('id');
      return;
    }
    if (!studentPasswordInput) {
      setError('กรุณากรอกรหัสผ่าน');
      return;
    }

    setLoading(true);
    try {
      const res = await api.loginStudent({
        studentId: check.normalized,
        password: studentPasswordInput,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateStudentRegistrationPayload({
      studentId: regStudentId,
      fullName: regFullName,
    });
    if (!check.valid) {
      setError(check.error || 'ข้อมูลสมัครสมาชิกไม่ถูกต้อง');
      return;
    }

    setLoading(true);
    try {
      const res = await api.registerStudentById({
        studentId: check.normalizedStudentId,
        fullName: regFullName.trim() || undefined,
        yearLevel: regYearLevel,
        academicYear: regAcademicYear,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (teacherMode === 'login' && !validateCaptchaOrError()) return;

    setLoading(true);
    try {
      if (teacherMode === 'register') {
        const res = await api.registerTeacher({
          username: teacherUsername,
          password: teacherPassword,
          fullName: teacherFullName,
        });
        onAuthenticated(res.user);
      } else {
        const res = await api.loginPassword({
          role: 'teacher',
          username: teacherUsername,
          password: teacherPassword,
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError((err as Error).message);
      if (teacherMode === 'login') refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!adminInitialized) {
      const check = validateAdminSetupPayload({
        fullName: adminFullName,
        username: adminUsername,
        password: adminPassword,
        confirmPassword: adminConfirmPassword,
      });
      if (!check.valid) {
        setError(check.error || 'กรุณาตรวจสอบข้อมูลผู้ดูแลระบบให้ครบถ้วน');
        return;
      }
    } else if (!validateCaptchaOrError()) {
      return;
    }

    setLoading(true);
    try {
      if (!adminInitialized) {
        const res = await api.setupFirstAdmin({
          username: adminUsername,
          password: adminPassword,
          confirmPassword: adminConfirmPassword,
          fullName: adminFullName,
        });
        onAdminInitialized();
        onAuthenticated(res.user);
      } else {
        const res = await api.loginPassword({
          role: 'admin',
          username: adminUsername,
          password: adminPassword,
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      if (!adminInitialized && msg.includes('ตั้งค่าครั้งแรกเรียบร้อยแล้ว')) {
        onAdminInitialized();
        refreshCaptcha();
      } else if (adminInitialized) {
        refreshCaptcha();
      }
    } finally {
      setLoading(false);
    }
  };

  const roleTabs = [
    { key: 'student' as const, label: 'นักศึกษา' },
    { key: 'teacher' as const, label: 'อาจารย์' },
    { key: 'admin' as const, label: 'ADMIN' },
  ];

  const inputClass =
    'w-full rounded-2xl border border-[#DCE6F2] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#F1F5F9] dark:placeholder:text-[#64748B] dark:focus:border-[#38BDF8] dark:focus:bg-[#0F172A]';

  const renderVerificationChallenge = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor="login-captcha-input"
          className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
        >
          รหัสยืนยันตัวตน 5 หลัก
        </label>
        <button
          type="button"
          onClick={refreshCaptcha}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          <span>สุ่มเลขใหม่</span>
        </button>
      </div>
      <div className="flex items-center gap-2.5">
        <div
          aria-label={`รหัสยืนยันตัวตน ${captchaCode}`}
          className="inline-flex min-w-[108px] items-center justify-center rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#334155] dark:bg-[#1E293B] px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.24em] text-[#1E3A8A] dark:text-[#7DD3FC] italic select-none tabular-nums"
        >
          {captchaCode}
        </div>
        <input
          id="login-captcha-input"
          type="text"
          inputMode="numeric"
          maxLength={5}
          required
          value={captchaInput}
          onChange={(e) => setCaptchaInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
          placeholder="ป้อนตัวเลข 5 หลัก"
          className={`${inputClass} tabular-nums`}
        />
      </div>
    </div>
  );

  return (
    <main className="relative min-h-screen flex flex-col justify-between px-4 py-6 sm:py-8 overflow-x-hidden bg-[#F4F8FC] bg-[radial-gradient(circle_at_50%_35%,rgba(59,130,246,0.12),rgba(147,197,253,0.06)_40%,transparent_72%)] dark:bg-[#0B1120] dark:bg-[radial-gradient(circle_at_50%_35%,rgba(37,99,235,0.18),transparent_68%)]">
      {/* Top-Right Minimal Floating Controls */}
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-end gap-2.5">
        <ThemeToggleButton variant="pill" className="rounded-full shadow-2xs" />
      </div>

      {/* Center Stage: Circular Crest + Title + Clean White Card */}
      <div className="mx-auto my-auto w-full max-w-[432px] py-6 flex flex-col items-center">
        {/* Circular Elevated Emblem */}
        <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-[#DCE6F2]/90 dark:border-[#334155] bg-white p-2.5 shadow-[0_12px_32px_rgba(30,58,138,0.10)] dark:shadow-black/40">
          <img
            src="/assets/aistudio/image_7437b452.png"
            alt="ตราสัญลักษณ์ EDU SOCIAL CARE CMRU"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain rounded-full"
          />
        </div>

        {/* Brand Title & Subtitle */}
        <div className="text-center space-y-1 mb-6">
          <h1 className="font-display text-xl sm:text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            ระบบทุนการศึกษา สาขาวิชาสังคมศึกษา
          </h1>
          <p className="text-sm font-medium text-[#2563EB] dark:text-[#60A5FA]">
            มหาวิทยาลัยราชภัฏเชียงใหม่
          </p>
        </div>

        {/* Clean White Minimalist Card */}
        <section className="w-full rounded-[24px] border border-[#DCE6F2]/90 bg-white dark:border-[#1E293B] dark:bg-[#111827] p-6 sm:p-7 shadow-[0_18px_50px_rgba(30,58,138,0.08)] dark:shadow-black/50 space-y-5">
          {!adminInitialized && activeRole !== 'admin' && (
            <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 px-4 py-3 text-xs text-[#1E3A8A] dark:text-[#BAE6FD]">
              <p className="font-semibold">เปิดใช้งานระบบครั้งแรก: กรุณาตั้งค่าผู้ดูแลระบบ</p>
              <p className="mt-0.5 leading-relaxed">
                เลือกแท็บ{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveRole('admin');
                    setError(null);
                  }}
                  className="font-semibold underline text-[#2563EB] dark:text-[#7DD3FC]"
                >
                  ADMIN
                </button>{' '}
                เพื่อสร้างบัญชีผู้ดูแลระบบคนแรก
              </p>
            </div>
          )}

          {/* Soft Rounded Segmented Tab Bar */}
          <div
            role="tablist"
            aria-label="ประเภทผู้ใช้งาน"
            className="grid grid-cols-3 gap-1 rounded-full bg-[#F1F5F9] dark:bg-[#0B1120] p-1"
          >
            {roleTabs.map((tab) => {
              const selected = activeRole === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveRole(tab.key);
                    setError(null);
                    setShowForgotHelp(false);
                    refreshCaptcha();
                  }}
                  className={`relative rounded-full py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    selected
                      ? 'text-[#1E3A8A] dark:text-[#7DD3FC] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="login-role-pill"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-full bg-white dark:bg-[#1E293B] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#3A1519] dark:text-[#FCA5A5]"
            >
              {error}
            </motion.div>
          )}

          {/* Role 1: Student */}
          {activeRole === 'student' && (
            <div className="space-y-4">
              {studentMode === 'login' ? (
                studentStep === 'id' ? (
                  <form onSubmit={handleStudentIdNext} className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="stu-login-id"
                          className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                        >
                          รหัสนักศึกษา
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setStudentMode('register');
                            if (studentIdInput.trim() && !regStudentId.trim()) {
                              setRegStudentId(studentIdInput.trim());
                            }
                            setError(null);
                          }}
                          className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                        >
                          สมัครสมาชิกใหม่
                        </button>
                      </div>
                      <input
                        id="stu-login-id"
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        autoComplete="username"
                        value={studentIdInput}
                        onChange={(e) =>
                          setStudentIdInput(e.target.value.replace(/\D/g, '').slice(0, 8))
                        }
                        placeholder="กรอกรหัสนักศึกษา"
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setShowForgotHelp((v) => !v)}
                        className="text-xs font-medium text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                      >
                        ลืมรหัสผ่าน?
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all"
                      >
                        <span>ถัดไป</span>
                        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>

                    {showForgotHelp && (
                      <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 p-3 text-xs text-[#1E3A8A] dark:text-[#BAE6FD] leading-relaxed">
                        เข้าใช้งานครั้งแรกใช้รหัสผ่านเป็น <strong>รหัสนักศึกษา 8 หลัก</strong> หากลืมรหัสผ่านกรุณาติดต่อผู้ดูแลระบบหรืออาจารย์ประจำสาขาเพื่อรีเซ็ตรหัสผ่าน
                      </div>
                    )}

                    <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setStudentMode('register');
                          if (studentIdInput.trim() && !regStudentId.trim()) {
                            setRegStudentId(studentIdInput.trim());
                          }
                          setError(null);
                        }}
                        className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#DCE6F2] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
                      >
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#1E3A8A] dark:bg-[#2563EB] text-white">
                          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span>สมัครสมาชิกด้วยรหัสนักศึกษา</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleStudentLogin} className="space-y-4">
                    <div className="flex items-center justify-between rounded-2xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#0F172A] px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
                        <GraduationCap className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                        <span>
                          รหัสนักศึกษา: <strong className="tabular-nums">{studentIdInput}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStudentStep('id');
                          setError(null);
                        }}
                        className="font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                      >
                        เปลี่ยนรหัส
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="stu-login-password"
                        className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                      >
                        รหัสผ่าน
                      </label>
                      <div className="relative">
                        <input
                          ref={studentPasswordRef}
                          id="stu-login-password"
                          type={showStudentPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={studentPasswordInput}
                          onChange={(e) => setStudentPasswordInput(e.target.value)}
                          placeholder="ครั้งแรกใช้รหัสนักศึกษา 8 หลัก"
                          className={`${inputClass} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowStudentPassword((v) => !v)}
                          aria-label={showStudentPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                        >
                          {showStudentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        เข้าใช้งานครั้งแรกใช้รหัสผ่านเป็นรหัสนักศึกษา 8 หลัก
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setStudentStep('id');
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ย้อนกลับ</span>
                      </button>

                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                      >
                        <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}</span>
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <form onSubmit={handleStudentRegister} className="space-y-3.5">
                  <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 px-3.5 py-2.5 text-xs text-[#1E3A8A] dark:text-[#BAE6FD] leading-relaxed">
                    ระบบจะสร้างบัญชีด้วยรหัสนักศึกษา 8 หลัก (รหัสผ่านเริ่มต้นคือรหัสนักศึกษาของคุณ) และให้ตั้งรหัสผ่านใหม่ทันทีเมื่อเข้าสู่ระบบ
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="stu-reg-id"
                      className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                    >
                      รหัสนักศึกษา 8 หลัก *
                    </label>
                    <input
                      id="stu-reg-id"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      value={regStudentId}
                      onChange={(e) => setRegStudentId(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="เช่น 69xxxxxx"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="stu-reg-name"
                      className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                    >
                      ชื่อ-นามสกุล (ไม่บังคับ)
                    </label>
                    <input
                      id="stu-reg-name"
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="เช่น นางสาวกานดา ใจดี"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="stu-reg-year-level"
                        className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                      >
                        ชั้นปีที่กำลังศึกษา
                      </label>
                      <select
                        id="stu-reg-year-level"
                        value={regYearLevel}
                        onChange={(e) => setRegYearLevel(e.target.value as YearLevel)}
                        className={inputClass}
                      >
                        {YEAR_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="stu-reg-academic-year"
                        className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                      >
                        ปีการศึกษา
                      </label>
                      <select
                        id="stu-reg-academic-year"
                        value={regAcademicYear}
                        onChange={(e) => setRegAcademicYear(e.target.value as AcademicYear)}
                        className={inputClass}
                      >
                        {ACADEMIC_YEARS.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStudentMode('login');
                        setError(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>กลับไปเข้าสู่ระบบ</span>
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{loading ? 'กำลังลงทะเบียน...' : 'สมัครสมาชิก'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Role 2: Teacher */}
          {activeRole === 'teacher' && (
            <form onSubmit={handleTeacherSubmit} className="space-y-4">
              {teacherMode === 'register' && (
                <div className="space-y-1">
                  <label
                    htmlFor="t-fullname"
                    className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                  >
                    ชื่อ-นามสกุลอาจารย์
                  </label>
                  <input
                    id="t-fullname"
                    type="text"
                    value={teacherFullName}
                    onChange={(e) => setTeacherFullName(e.target.value)}
                    placeholder="เช่น อ.ดร.สุภาพร วงศ์ล้านนา"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="t-user"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  ชื่อผู้ใช้งาน (อาจารย์)
                </label>
                <input
                  id="t-user"
                  type="text"
                  required
                  value={teacherUsername}
                  onChange={(e) => setTeacherUsername(e.target.value)}
                  placeholder="กรอกชื่อผู้ใช้งาน เช่น ajarn.somchai"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="t-pass"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  รหัสผ่าน
                </label>
                <div className="relative">
                  <input
                    id="t-pass"
                    type={showTeacherPassword ? 'text' : 'password'}
                    required
                    value={teacherPassword}
                    onChange={(e) => setTeacherPassword(e.target.value)}
                    placeholder={
                      teacherMode === 'register'
                        ? 'อย่างน้อย 8 ตัวอักษร (ตัวอักษรและตัวเลข)'
                        : 'กรอกรหัสผ่าน'
                    }
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowTeacherPassword((v) => !v)}
                    aria-label={showTeacherPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                  >
                    {showTeacherPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {teacherMode === 'login' && renderVerificationChallenge()}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((v) => !v)}
                  className="text-xs font-medium text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                >
                  ลืมรหัสผ่าน?
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  {teacherMode === 'register' ? (
                    <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {loading
                      ? 'กำลังดำเนินการ...'
                      : teacherMode === 'register'
                        ? 'สมัครสมาชิกอาจารย์'
                        : 'เข้าสู่ระบบ'}
                  </span>
                </button>
              </div>

              <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setTeacherMode((m) => (m === 'login' ? 'register' : 'login'));
                    setError(null);
                    refreshCaptcha();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DCE6F2] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
                >
                  <UserPlus className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>
                    {teacherMode === 'login'
                      ? 'สมัครสมาชิก (อาจารย์ประจำสาขา)'
                      : 'มีบัญชีแล้ว? กลับไปเข้าสู่ระบบอาจารย์'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Role 3: Admin */}
          {activeRole === 'admin' && (() => {
            const adminPwdCheck = evaluateAdminSetupPassword(adminPassword);
            const adminPwdMatched =
              Boolean(adminPassword) && adminConfirmPassword === adminPassword;
            return (
              <form onSubmit={handleAdminSubmit} className="space-y-3.5">
                {!adminInitialized && (
                  <>
                    <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 px-3.5 py-2.5 text-xs text-[#1E3A8A] dark:text-[#BAE6FD] leading-relaxed">
                      <p className="font-semibold">ตั้งค่าบัญชีผู้ดูแลระบบหลัก (เข้าใช้งานครั้งแรก)</p>
                      <p className="mt-0.5">หลังสร้างสำเร็จระบบจะพาเข้าสู่หน้าจัดการทันที</p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="adm-name"
                        className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                      >
                        ชื่อ-นามสกุลผู้ดูแลระบบ *
                      </label>
                      <input
                        id="adm-name"
                        type="text"
                        required
                        value={adminFullName}
                        onChange={(e) => setAdminFullName(e.target.value)}
                        placeholder="เช่น เจ้าหน้าที่งานทุนการศึกษา"
                        className={inputClass}
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="adm-user"
                    className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                  >
                    ชื่อผู้ใช้ผู้ดูแลระบบ (ADMIN)
                  </label>
                  <input
                    id="adm-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    placeholder={!adminInitialized ? 'เช่น admin' : 'กรอกชื่อผู้ใช้งานผู้ดูแลระบบ'}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="adm-pass"
                    className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                  >
                    รหัสผ่าน
                  </label>
                  <div className="relative">
                    <input
                      id="adm-pass"
                      type={showAdminPassword ? 'text' : 'password'}
                      required
                      autoComplete={!adminInitialized ? 'new-password' : 'current-password'}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder={
                        !adminInitialized
                          ? `อย่างน้อย ${MIN_ADMIN_PASSWORD_LENGTH} ตัวอักษร`
                          : 'กรอกรหัสผ่านผู้ดูแลระบบ'
                      }
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword((v) => !v)}
                      aria-label={showAdminPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                    >
                      {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {!adminInitialized && (
                  <>
                    <div className="space-y-1">
                      <label
                        htmlFor="adm-pass-confirm"
                        className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                      >
                        ยืนยันรหัสผ่าน *
                      </label>
                      <div className="relative">
                        <input
                          id="adm-pass-confirm"
                          type={showAdminConfirmPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={adminConfirmPassword}
                          onChange={(e) => setAdminConfirmPassword(e.target.value)}
                          placeholder="กรอกรหัสผ่านอีกครั้ง"
                          className={`${inputClass} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminConfirmPassword((v) => !v)}
                          aria-label={showAdminConfirmPassword ? 'ซ่อนยืนยันรหัสผ่าน' : 'แสดงยืนยันรหัสผ่าน'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                        >
                          {showAdminConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 rounded-2xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#0F172A] px-3 py-2 text-[11px]">
                      <li className={adminPwdCheck.minLength ? 'text-[#15803D] dark:text-[#4ADE80] font-medium' : 'text-[#64748B] dark:text-[#94A3B8]'}>
                        {adminPwdCheck.minLength ? '✓' : '○'} ยาวอย่างน้อย {MIN_ADMIN_PASSWORD_LENGTH} ตัวอักษร
                      </li>
                      <li className={adminPwdCheck.hasLetter && adminPwdCheck.hasDigit ? 'text-[#15803D] dark:text-[#4ADE80] font-medium' : 'text-[#64748B] dark:text-[#94A3B8]'}>
                        {adminPwdCheck.hasLetter && adminPwdCheck.hasDigit ? '✓' : '○'} ตัวอักษรและตัวเลข
                      </li>
                      <li className={`sm:col-span-2 ${adminPwdMatched ? 'text-[#15803D] dark:text-[#4ADE80] font-medium' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                        {adminPwdMatched ? '✓' : '○'} ยืนยันรหัสผ่านตรงกัน
                      </li>
                    </ul>
                  </>
                )}

                {adminInitialized && renderVerificationChallenge()}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForgotHelp((v) => !v)}
                    className="text-xs font-medium text-[#64748B] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#7DD3FC]"
                  >
                    {!adminInitialized ? 'วิธีตั้งค่าครั้งแรก?' : 'ลืมรหัสผ่าน?'}
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {loading
                        ? 'กำลังดำเนินการ...'
                        : !adminInitialized
                          ? 'เปิดระบบและเข้าใช้งาน'
                          : 'เข้าสู่ระบบ'}
                    </span>
                  </button>
                </div>
              </form>
            );
          })()}

          {showForgotHelp && activeRole !== 'student' && (
            <div className="rounded-2xl border border-[#BAE6FD] bg-[#EFF6FF] dark:border-[#1D4ED8] dark:bg-[#172554]/50 px-4 py-3 text-xs text-[#1E3A8A] dark:text-[#BAE6FD] leading-relaxed">
              {activeRole === 'admin'
                ? !adminInitialized
                  ? 'ระบบยังไม่เคยสร้างบัญชีผู้ดูแลระบบ ท่านสามารถกรอกข้อมูลด้านบนเพื่อสร้างบัญชีผู้ดูแลระบบคนแรกได้ทันที'
                  : 'หากผู้ดูแลระบบลืมรหัสผ่าน กรุณาติดต่อผู้ดูแลระบบอีกท่านในสาขาวิชาสังคมศึกษาเพื่อรีเซ็ตรหัสผ่าน'
                : 'อาจารย์ประจำสาขาสามารถติดต่อผู้ดูแลระบบสาขาวิชาสังคมศึกษาเพื่อรีเซ็ตรหัสผ่านใหม่ได้ทันที'}
            </div>
          )}
        </section>
      </div>

      {/* Minimal Centered Footer */}
      <footer className="text-center text-xs text-[#94A3B8] dark:text-[#64748B]">
        © 2569 มหาวิทยาลัยราชภัฏเชียงใหม่ · EDU SOCIAL CARE CMRU
      </footer>
    </main>
  );
}
