import { Suspense, lazy, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
  Home,
  KeyRound,
  Lock,
  Paperclip,
  Printer,
  TrendingUp,
  User,
} from 'lucide-react';
import type {
  BasicInfoData,
  GradeRecord,
  ScholarshipApplicationData,
  StudentFullRecord,
  VolunteerRecord,
} from '../types/scholarship';
import {
  calculateApprovedVolunteerHours,
  getApplicationStatusMeta,
  isVolunteerModuleUnlocked,
} from '../utils/scholarshipLogic';
import { DashboardShell, type SidebarNavGroup } from './DashboardShell';
import { StudentApplicationForm } from './StudentApplicationForm';
import { StudentBasicInfoForm } from './StudentBasicInfoForm';
import { StudentDocumentsView } from './StudentDocumentsView';
import { StudentGradesView } from './StudentGradesView';
import { StudentProgressView } from './StudentProgressView';
import { StudentVolunteerView } from './StudentVolunteerView';

const ChangePasswordPanel = lazy(() =>
  import('./ChangePasswordPanel').then((m) => ({ default: m.ChangePasswordPanel }))
);
const StudentProfilePrintView = lazy(() =>
  import('./StudentProfilePrintView').then((m) => ({ default: m.StudentProfilePrintView }))
);
const ScholarshipOverviewPanel = lazy(() =>
  import('./ScholarshipOverviewPanel').then((m) => ({ default: m.ScholarshipOverviewPanel }))
);

export type StudentSectionKey =
  | 'home'
  | 'overview'
  | 'basic'
  | 'documents'
  | 'application'
  | 'volunteer'
  | 'grades'
  | 'progress'
  | 'password';

interface StudentDashboardProps {
  bundle: StudentFullRecord;
  teacherNames?: string[];
  activeSection: StudentSectionKey;
  onSelectSection: (section: StudentSectionKey) => void;
  onUpdateBundle: (next: StudentFullRecord) => void;
  onLogout: () => void;
  onDeleteAccount?: () => Promise<void>;
  statusBanner?: string | null;
  onDismissStatusBanner?: () => void;
}

const SECTION_META: Record<StudentSectionKey, { title: string; subtitle: string }> = {
  home: {
    title: 'หน้าหลัก',
    subtitle: 'ภาพรวมการสมัครทุนการศึกษา สาขาวิชาสังคมศึกษา',
  },
  overview: {
    title: 'ภาพรวมข้อมูลทุน',
    subtitle: 'สรุปข้อมูลทุนการศึกษา สาขาวิชาสังคมศึกษา',
  },
  basic: {
    title: '1. ข้อมูลพื้นฐาน',
    subtitle: 'ข้อมูลส่วนตัว เกรดเฉลี่ย และทุนการศึกษาที่ได้รับ',
  },
  documents: {
    title: '2. เอกสารส่วนตัว',
    subtitle: 'อัปโหลดสำเนาบัตรประชาชน ทะเบียนบ้าน และภาพถ่ายบ้านพร้อมผู้ปกครอง',
  },
  application: {
    title: '3. กรอกใบสมัครทุนสาขาสังคมศึกษา',
    subtitle: 'ดึงข้อมูลจากส่วนที่ 1 และระบุเหตุผลความจำเป็นในการขอรับทุน',
  },
  volunteer: {
    title: '4. ระบบจิตอาสาหลังได้รับทุน',
    subtitle: 'บันทึกกิจกรรมจิตอาสาและจำนวนชั่วโมง',
  },
  grades: {
    title: 'บันทึกผลการเรียน',
    subtitle: 'บันทึก GPA ภาคเรียนที่ 1 และ 2',
  },
  progress: {
    title: 'ติดตามสถานะ',
    subtitle: 'ตรวจสอบความคืบหน้าและความเห็นอาจารย์ประจำสาขา',
  },
  password: {
    title: 'เปลี่ยนรหัสผ่าน',
    subtitle: 'จัดการความปลอดภัยบัญชีนักศึกษา',
  },
};

export function StudentDashboard({
  bundle,
  teacherNames,
  activeSection,
  onSelectSection,
  onUpdateBundle,
  onLogout,
  onDeleteAccount,
  statusBanner,
  onDismissStatusBanner,
}: StudentDashboardProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [basicDraft, setBasicDraft] = useState<BasicInfoData | null>(null);
  const [appDraft, setAppDraft] = useState<ScholarshipApplicationData | null>(null);

  const { user, basicInfo, application, grades, volunteers } = bundle;
  const statusMeta = getApplicationStatusMeta(application?.status);
  const volunteerUnlocked = isVolunteerModuleUnlocked(application);
  const volSummary = calculateApprovedVolunteerHours(volunteers);

  const hasIdCard = (basicInfo.idCardDocs || []).length > 0;
  const hasHouseReg = (basicInfo.houseRegDocs || []).length > 0;
  const hasHousePhoto = (basicInfo.housePhotos || []).length > 0;
  const completedDocCategories = [hasIdCard, hasHouseReg, hasHousePhoto].filter(Boolean).length;
  const personalDocCount =
    (basicInfo.idCardDocs || []).length +
    (basicInfo.houseRegDocs || []).length +
    (basicInfo.housePhotos || []).length;

  const basicDone = Boolean(basicInfo.pdpaConsented && !basicInfo.isDraft);
  const appSubmitted = Boolean(application && application.status !== 'draft');

  const handleBasicUpdated = (nextBasic: BasicInfoData) => {
    setBasicDraft(null);
    onUpdateBundle({ ...bundle, basicInfo: nextBasic });
  };

  const handleApplicationSaved = (nextApp: ScholarshipApplicationData) => {
    setAppDraft(null);
    onUpdateBundle({ ...bundle, application: nextApp });
  };

  const handleGradeSaved = (grade: GradeRecord) => {
    const others = grades.filter((g) => g.id !== grade.id);
    onUpdateBundle({ ...bundle, grades: [...others, grade] });
  };

  const handleVolunteerAdded = (vol: VolunteerRecord) => {
    onUpdateBundle({ ...bundle, volunteers: [vol, ...volunteers] });
  };

  // Clean flat navigation matching reference sidebar
  const navGroups: SidebarNavGroup[] = [
    {
      items: [
        { key: 'home', label: 'หน้าหลัก', icon: Home },
        { key: 'basic', label: 'ข้อมูลพื้นฐาน', icon: User },
        { key: 'application', label: 'ใบสมัครทุนสาขา', icon: GraduationCap },
        {
          key: 'volunteer',
          label: 'ข้อมูลการทำจิตอาสา',
          icon: volunteerUnlocked ? HeartHandshake : Lock,
        },
        { key: 'documents', label: 'เอกสารส่วนตัว', icon: Paperclip },
      ],
    },
  ];

  const actionRows: {
    key: StudentSectionKey;
    title: string;
    subtitle: string;
    statusLabel: string;
    statusTone: string;
    highlightTitle?: boolean;
  }[] = [
    {
      key: 'basic',
      title: '1. ข้อมูลกรอกข้อมูลพื้นฐาน',
      subtitle: 'ข้อมูลส่วนตัว เกรดเฉลี่ย และรายได้ครอบครัว',
      statusLabel: basicDone ? 'ดำเนินการแล้ว →' : 'รอดำเนินการ →',
      statusTone: basicDone
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-[#64748B] dark:text-[#94A3B8]',
    },
    {
      key: 'application',
      title: '2. ข้อมูลการสมัครทุนสาขา',
      subtitle: 'ดึงข้อมูลจากส่วนที่ 1 และระบุเหตุผลความจำเป็น',
      statusLabel: appSubmitted ? `${statusMeta.label} →` : 'รอดำเนินการ →',
      statusTone: appSubmitted
        ? 'text-[#2563EB] dark:text-[#60A5FA]'
        : 'text-[#64748B] dark:text-[#94A3B8]',
    },
    {
      key: 'volunteer',
      title: '3. ข้อมูลการทำจิตอาสา',
      subtitle: volunteerUnlocked
        ? 'บันทึกกิจกรรมจิตอาสาและจำนวนชั่วโมง'
        : 'เปิดใช้งานอัตโนมัติหลังได้รับอนุมัติทุน',
      statusLabel: volunteerUnlocked ? `${volSummary.approvedHours} ชม. →` : 'รอปลดล็อก →',
      statusTone: volunteerUnlocked
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-[#64748B] dark:text-[#94A3B8]',
    },
    {
      key: 'documents',
      title: '4. ข้อมูลการแนบหลักฐาน',
      subtitle: 'อัปโหลดสำเนาบัตร ทะเบียนบ้าน และรูปถ่ายบ้านพร้อมผู้ปกครอง',
      statusLabel: `${completedDocCategories} / 3 →`,
      statusTone: 'text-[#2563EB] dark:text-[#60A5FA]',
      highlightTitle: completedDocCategories < 3,
    },
  ];

  const meta = SECTION_META[activeSection];
  const homeSubtitle =
    activeSection === 'home'
      ? `ภาพรวมการสมัครทุนการศึกษา สาขาวิชาสังคมศึกษา ประจำปีการศึกษา ${basicInfo.academicYear}`
      : meta.subtitle;

  const statusColorClass =
    application?.status === 'approved'
      ? 'text-emerald-600 dark:text-emerald-400'
      : application?.status === 'submitted' || application?.status === 'reviewing'
        ? 'text-[#2563EB] dark:text-[#60A5FA]'
        : 'text-[#D97706] dark:text-[#FBBF24]';

  return (
    <DashboardShell
      user={user}
      profilePhotoUrl={basicInfo.profilePhoto?.url || null}
      profilePhotoDriveFileId={basicInfo.profilePhoto?.driveFileId || null}
      pageTitle={meta.title}
      pageSubtitle={homeSubtitle}
      activeNavKey={activeSection}
      navGroups={navGroups}
      onSelectNav={(key) => onSelectSection(key as StudentSectionKey)}
      onGoHome={() => onSelectSection('home')}
      onLogout={onLogout}
      mobileMenuOpen={mobileMenuOpen}
      onSetMobileMenuOpen={setMobileMenuOpen}
      contentMaxWidth={activeSection === 'overview' ? 'wide' : 'default'}
      sidebarExtraSlot={
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('overview');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
              activeSection === 'overview'
                ? 'bg-[#EEF4FF] text-[#1D4ED8] font-semibold dark:bg-[#1E293B] dark:text-[#7DD3FC]'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/60'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>ภาพรวมข้อมูลทุน</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('grades');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
              activeSection === 'grades'
                ? 'bg-[#EEF4FF] text-[#1D4ED8] font-semibold dark:bg-[#1E293B] dark:text-[#7DD3FC]'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/60'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
              <span>บันทึกผลการเรียน</span>
            </span>
            {grades.length > 0 && (
              <span className="text-[11px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                {grades.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('password');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
              activeSection === 'password'
                ? 'bg-[#EEF4FF] text-[#1D4ED8] font-semibold dark:bg-[#1E293B] dark:text-[#7DD3FC]'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]/60'
            }`}
          >
            <KeyRound className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
            <span>เปลี่ยนรหัสผ่าน</span>
          </button>
        </div>
      }
      topRightSlot={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSection('progress')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6F2] bg-white dark:border-[#334155] dark:bg-[#111827] px-3 py-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap"
          >
            <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ติดตามสถานะ</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6F2] bg-white dark:border-[#334155] dark:bg-[#111827] px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] dark:text-[#7DD3FC] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>พิมพ์โปรไฟล์ PDF</span>
          </button>
        </div>
      }
    >
      {statusBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/50 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusBanner}</span>
          </span>
          {onDismissStatusBanner && (
            <button
              type="button"
              onClick={onDismissStatusBanner}
              className="text-xs font-semibold underline hover:text-emerald-900 dark:hover:text-emerald-200"
            >
              ปิด
            </button>
          )}
        </div>
      )}

      <div>
        {activeSection === 'password' && (
          <Suspense fallback={null}>
            <ChangePasswordPanel
              mode="self"
              user={user}
              onPasswordChanged={(updatedUser) => {
                onUpdateBundle({ ...bundle, user: updatedUser });
              }}
            />
          </Suspense>
        )}

          {activeSection === 'basic' && (
            <StudentBasicInfoForm
              basicInfo={basicInfo}
              draftBasicInfo={basicDraft}
              onDraftChange={setBasicDraft}
              onUpdated={handleBasicUpdated}
              onGoToDocuments={() => onSelectSection('documents')}
              onGoToApplication={() => onSelectSection('application')}
              onDeleteAccount={onDeleteAccount}
            />
          )}

          {activeSection === 'documents' && (
            <StudentDocumentsView
              basicInfo={basicInfo}
              onUpdated={handleBasicUpdated}
              onGoToApplication={() => onSelectSection('application')}
            />
          )}

          {activeSection === 'application' && (
            <StudentApplicationForm
              studentUserId={user.id}
              basicInfo={basicInfo}
              existingApplication={application}
              draftApplication={appDraft}
              onDraftChange={setAppDraft}
              onSaved={handleApplicationSaved}
            />
          )}

          {activeSection === 'grades' && (
            <StudentGradesView
              grades={grades}
              defaultAcademicYear={basicInfo.academicYear}
              defaultYearLevel={basicInfo.yearLevel}
              studentId={basicInfo.studentId || user.studentId}
              onGradeSaved={handleGradeSaved}
            />
          )}

          {activeSection === 'progress' && (
            <StudentProgressView
              basicInfo={basicInfo}
              application={application}
              grades={grades}
              volunteers={volunteers}
              onNavigate={onSelectSection}
            />
          )}

          {activeSection === 'volunteer' && (
            <StudentVolunteerView
              application={application}
              volunteers={volunteers}
              defaultAcademicYear={basicInfo.academicYear}
              studentId={basicInfo.studentId || user.studentId}
              onVolunteerAdded={handleVolunteerAdded}
              onGoToProgress={() => onSelectSection('progress')}
            />
          )}

          {activeSection === 'overview' && (
            <Suspense
              fallback={
                <div className="py-12 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  กำลังโหลดภาพรวมข้อมูลทุน...
                </div>
              }
            >
              <ScholarshipOverviewPanel />
            </Suspense>
          )}

          {activeSection === 'home' && (
            <div className="space-y-5">
              {/* Row 1: 3 Minimalist Summary Stat Cards */}
              <section
                aria-label="สรุปข้อมูลสำคัญ"
                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <div className="rounded-2xl border border-[#E8EFF8] bg-white dark:border-[#1E293B] dark:bg-[#111827] px-6 py-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    สถานะการสมัครทุน
                  </p>
                  <p className={`mt-2 font-display text-lg font-bold ${statusColorClass}`}>
                    {statusMeta.label}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E8EFF8] bg-white dark:border-[#1E293B] dark:bg-[#111827] px-6 py-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    ชั่วโมงจิตอาสาสะสม
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {volSummary.approvedHours} ชั่วโมง
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E8EFF8] bg-white dark:border-[#1E293B] dark:bg-[#111827] px-6 py-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    หลักฐานที่แนบแล้ว
                  </p>
                  <p className="mt-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {personalDocCount} รายการ ({completedDocCategories} / 3 หมวด)
                  </p>
                </div>
              </section>

              {/* Row 2: Clean White 4-Step Action List Card */}
              <section
                aria-label="ขั้นตอนการดำเนินการของนักศึกษา"
                className="rounded-2xl border border-[#E8EFF8] bg-white dark:border-[#1E293B] dark:bg-[#111827] shadow-[0_6px_24px_rgba(15,23,42,0.04)] divide-y divide-[#F1F5F9] dark:divide-[#1E293B] overflow-hidden"
              >
                {actionRows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => onSelectSection(row.key)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p
                        className={`font-display text-sm font-semibold ${
                          row.highlightTitle
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'text-[#0F172A] dark:text-[#F1F5F9]'
                        }`}
                      >
                        {row.title}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {row.subtitle}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold tabular-nums whitespace-nowrap ${row.statusTone}`}
                    >
                      {row.statusLabel}
                    </span>
                  </button>
                ))}
              </section>

              {application?.advisorComment && (
                <section className="rounded-2xl border border-[#BFDBFE] bg-white dark:border-[#1E40AF] dark:bg-[#111827] px-6 py-4 space-y-1 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
                  <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                    ความคิดเห็นจากอาจารย์ประจำสาขา
                  </p>
                  <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                    {application.advisorComment}
                  </p>
                </section>
              )}
            </div>
          )}
      </div>

      {showPrintModal && (
        <Suspense fallback={null}>
          <StudentProfilePrintView
            record={bundle}
            currentUser={user}
            teacherNames={teacherNames}
            onClose={() => setShowPrintModal(false)}
          />
        </Suspense>
      )}
    </DashboardShell>
  );
}
