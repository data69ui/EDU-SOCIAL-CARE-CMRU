import { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileUp,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  LayoutDashboard,
  Lock,
  Printer,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
  sanitizeReceivedScholarships,
} from '../utils/scholarshipLogic';
import { DashboardShell, type SidebarNavGroup } from './DashboardShell';
import { ChangePasswordPanel } from './ChangePasswordPanel';
import { StudentApplicationForm } from './StudentApplicationForm';
import { StudentBasicInfoForm } from './StudentBasicInfoForm';
import { StudentDocumentsView } from './StudentDocumentsView';
import { StudentGradesView } from './StudentGradesView';
import { StudentProfilePrintView } from './StudentProfilePrintView';
import { StudentProgressView } from './StudentProgressView';
import { StudentVolunteerView } from './StudentVolunteerView';
import { ScholarshipOverviewPanel } from './ScholarshipOverviewPanel';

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

const SECTION_META: Record<StudentSectionKey, { title: string; breadcrumb: string }> = {
  home: { title: 'ภาพรวมนักศึกษา', breadcrumb: 'สถานะทุนการศึกษา เอกสาร และกิจกรรมจิตอาสา' },
  overview: {
    title: 'ภาพรวมข้อมูลทุน',
    breadcrumb: 'สรุปข้อมูลทุนการศึกษา สาขาวิชาสังคมศึกษา',
  },
  basic: { title: '1. ข้อมูลพื้นฐาน', breadcrumb: 'ข้อมูลส่วนตัว ประวัติการศึกษา และทุนที่ได้รับ' },
  documents: { title: '2. เอกสารส่วนตัว', breadcrumb: 'บัตรประชาชน ทะเบียนบ้าน และภาพถ่ายบ้านพร้อมผู้ปกครอง' },
  application: {
    title: '3. กรอกใบสมัครทุนสาขาสังคมศึกษา',
    breadcrumb: 'ดึงข้อมูลจากส่วนที่ 1 และกรอกคำร้องขอรับทุน',
  },
  volunteer: { title: '4. ระบบจิตอาสาหลังได้รับทุน', breadcrumb: 'บันทึกกิจกรรมและชั่วโมงจิตอาสา' },
  grades: { title: 'บันทึกผลการเรียน', breadcrumb: 'บันทึก GPA ภาคเรียนที่ 1 และ 2' },
  progress: { title: 'ติดตามผลพิจารณาทุน', breadcrumb: 'ตรวจสอบความคืบหน้าและความเห็นอาจารย์' },
  password: { title: 'เปลี่ยนรหัสผ่าน', breadcrumb: 'จัดการความปลอดภัยบัญชีนักศึกษา' },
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
  const myScholarships =
    basicInfo.hasOtherScholarship === 'ได้รับทุน'
      ? sanitizeReceivedScholarships(basicInfo.receivedScholarships, basicInfo.otherScholarshipDetail)
      : [];

  const personalDocCount =
    (basicInfo.idCardDocs || []).length +
    (basicInfo.houseRegDocs || []).length +
    (basicInfo.housePhotos || []).length;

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

  const checklistSteps = [
    {
      label: '1. ข้อมูลพื้นฐาน & PDPA',
      done: Boolean(basicInfo.pdpaConsented && !basicInfo.isDraft),
      key: 'basic' as const,
    },
    {
      label: '2. อัปโหลดเอกสารส่วนตัว',
      done: personalDocCount >= 2,
      key: 'documents' as const,
    },
    {
      label: '3. กรอกและยื่นใบสมัครทุน',
      done: Boolean(application && application.status !== 'draft'),
      key: 'application' as const,
    },
    {
      label: '4. ระบบจิตอาสาหลังได้รับทุน',
      done: volunteerUnlocked,
      key: 'volunteer' as const,
    },
  ];
  const completedCount = checklistSteps.filter((s) => s.done).length;
  const progressPct = Math.round((completedCount / checklistSteps.length) * 100);

  // Strictly 4 Clean Main Menus in the Left Sidebar
  const navGroups: SidebarNavGroup[] = [
    {
      title: 'เมนูหลักนักศึกษา (4 ขั้นตอน)',
      items: [
        {
          key: 'basic',
          label: '1. ข้อมูลพื้นฐาน',
          icon: UserCheck,
          badge: basicInfo.pdpaConsented && !basicInfo.isDraft ? 'ครบ' : undefined,
        },
        {
          key: 'documents',
          label: '2. เอกสารส่วนตัว',
          icon: FileUp,
          badge: personalDocCount > 0 ? personalDocCount : undefined,
        },
        {
          key: 'application',
          label: '3. กรอกใบสมัครทุนสาขาสังคมศึกษา',
          icon: FileSpreadsheet,
        },
        {
          key: 'volunteer',
          label: '4. ระบบจิตอาสาหลังได้รับทุน',
          icon: volunteerUnlocked ? HeartHandshake : Lock,
          badge: volunteerUnlocked ? `${volSummary.approvedHours} ชม.` : 'ล็อก',
        },
      ],
    },
  ];

  const kpiCards = [
    {
      title: 'สถานะการสมัครทุน',
      value: statusMeta.label,
      meta: `ความพร้อม ${completedCount}/4 ขั้นตอน (${progressPct}%)`,
      iconBg: 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-[#1E293B] dark:text-[#60A5FA]',
      icon: ClipboardCheck,
    },
    {
      title: 'เกรดเฉลี่ยสะสม (GPAX)',
      value: basicInfo.gpax || '-',
      meta: `${basicInfo.yearLevel} · กยศ.: ${basicInfo.hasStudentLoan || 'ไม่กู้'}`,
      iconBg: 'bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0C4A6E]/40 dark:text-[#38BDF8]',
      icon: GraduationCap,
    },
    {
      title: 'เอกสารส่วนตัวที่แนบแล้ว',
      value: `${personalDocCount} ไฟล์`,
      meta: `บันทึกผลการเรียน ${grades.length} ภาคเรียน`,
      iconBg: 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#362811] dark:text-[#FBBF24]',
      icon: FileUp,
    },
    {
      title: 'ชั่วโมงจิตอาสา (อนุมัติ)',
      value: `${volSummary.approvedHours} ชม.`,
      meta: volunteerUnlocked
        ? `รออนุมัติ ${volSummary.pendingHours} ชม.`
        : 'เปิดใช้งานหลังได้รับอนุมัติทุน',
      iconBg: 'bg-[#ECFDF5] text-[#15803D] dark:bg-[#143322] dark:text-[#4ADE80]',
      icon: HeartHandshake,
    },
  ];

  const meta = SECTION_META[activeSection];

  return (
    <DashboardShell
      user={user}
      profilePhotoUrl={basicInfo.profilePhoto?.url || null}
      profilePhotoDriveFileId={basicInfo.profilePhoto?.driveFileId || null}
      pageTitle={meta.title}
      breadcrumb={meta.breadcrumb}
      activeNavKey={activeSection}
      navGroups={navGroups}
      onSelectNav={(key) => onSelectSection(key as StudentSectionKey)}
      onGoHome={() => onSelectSection('home')}
      onLogout={onLogout}
      mobileMenuOpen={mobileMenuOpen}
      onSetMobileMenuOpen={setMobileMenuOpen}
      sidebarExtraSlot={
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection('home');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
              activeSection === 'home'
                ? 'bg-white/15 text-white'
                : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ภาพรวม &amp; ความคืบหน้า</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('overview');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
              activeSection === 'overview'
                ? 'bg-white/15 text-white'
                : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ภาพรวมข้อมูลทุน</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('grades');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
              activeSection === 'grades'
                ? 'bg-white/15 text-white'
                : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>บันทึกผลการเรียน ({grades.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectSection('password');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
              activeSection === 'password'
                ? 'bg-white/15 text-white'
                : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>เปลี่ยนรหัสผ่าน</span>
          </button>
        </div>
      }
      topRightSlot={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-[#1E3A8A] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#334155] transition-colors whitespace-nowrap"
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ภาพรวมข้อมูลทุน</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('progress')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#334155] dark:bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-[#1E3A8A] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#334155] transition-colors whitespace-nowrap"
          >
            <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ติดตามสถานะ</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors whitespace-nowrap"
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
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/50 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300"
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

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeSection === 'password' && (
            <ChangePasswordPanel
              mode="self"
              user={user}
              onPasswordChanged={(updatedUser) => {
                onUpdateBundle({ ...bundle, user: updatedUser });
              }}
            />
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

          {activeSection === 'overview' && <ScholarshipOverviewPanel />}

          {activeSection === 'home' && (
            <div className="space-y-6">
              {/* Row 1: 4 KPI Cards */}
              <section
                aria-label="สรุปข้อมูลทุนการศึกษาของฉัน"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                {kpiCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.title}
                      className="rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 flex items-start gap-4 surface-card transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconBg}`}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          {card.title}
                        </p>
                        <p
                          className={`font-display font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums leading-snug ${
                            card.value.length > 14 ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
                          }`}
                        >
                          {card.value}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-snug">
                          {card.meta}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* Row 2: 4-Step Progress Tracker */}
              <section className="rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-6 space-y-5 surface-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      ขั้นตอนการขอรับทุนการศึกษา (4 ส่วนหลัก)
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      สวัสดี {basicInfo.fullName || user.fullName} · ดำเนินการครบตามลำดับขั้นตอนได้ทันที
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] dark:border-[#1E40AF] dark:bg-[#1E293B] px-2.5 py-1 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                    {completedCount}/4 ขั้นตอน ({progressPct}%)
                  </span>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2ECF7] dark:bg-[#1E293B]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#38BDF8] transition-all duration-300"
                    style={{ width: `${Math.max(8, progressPct)}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {checklistSteps.map((step) => (
                    <button
                      key={step.key}
                      type="button"
                      onClick={() => onSelectSection(step.key)}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        step.done
                          ? 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-300 dark:border-emerald-800 dark:bg-emerald-950/30'
                          : 'border-[#DCE6F2] bg-[#F4F8FC]/70 hover:border-[#2563EB]/50 dark:border-[#1E293B] dark:bg-[#0F172A]/70 dark:hover:border-[#38BDF8]/50'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 ${
                          step.done
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[#94A3B8] dark:text-[#64748B]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {step.label}
                      </span>
                    </button>
                  ))}
                </div>

                {application?.advisorComment && (
                  <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#1E40AF] dark:bg-[#1E293B] p-4 space-y-1">
                    <p className="text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                      ความคิดเห็นจากอาจารย์ประจำสาขา
                    </p>
                    <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                      {application.advisorComment}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-[#DCE6F2] bg-[#F4F8FC]/70 dark:border-[#1E293B] dark:bg-[#0F172A] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                      <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>ทุนการศึกษาที่ได้รับ ({myScholarships.length} รายการ)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectSection('basic')}
                      className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                    >
                      แก้ไขในส่วนที่ 1
                    </button>
                  </div>
                  {myScholarships.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      ยังไม่ได้เลือกทุนการศึกษาที่ได้รับ (สามารถติ๊กเลือก 11 รายการได้ในส่วนที่ 1 ข้อมูลพื้นฐาน)
                    </p>
                  ) : (
                    <ul className="space-y-1 text-xs text-[#0F172A] dark:text-[#F1F5F9] list-disc pl-5">
                      {myScholarships.map((s) => (
                        <li key={s.id}>
                          <span className="font-semibold">{s.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {showPrintModal && (
        <StudentProfilePrintView
          record={bundle}
          currentUser={user}
          teacherNames={teacherNames}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </DashboardShell>
  );
}
