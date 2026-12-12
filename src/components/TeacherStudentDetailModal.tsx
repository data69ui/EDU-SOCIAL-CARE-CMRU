import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  Loader2,
  Printer,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type {
  ApplicationStatus,
  StudentFullRecord,
  StudentStatusColor,
  UploadedFileMeta,
  UserAccount,
} from '../types/scholarship';
import {
  calculateApprovedVolunteerHours,
  formatReceivedScholarshipsText,
  formatStructuredAddress,
  getApplicationStatusMeta,
  getStudentStatusColorMeta,
  resolveStudentStatusColor,
  sanitizeReceivedScholarships,
} from '../utils/scholarshipLogic';
import { exportElementToPdf } from '../utils/pdfExport';
import { buildStudentProfilePdfFilename } from '../utils/pdfHelpers';
import { DriveImage } from './DriveMedia';
import { StudentProfileA4Sheet } from './StudentProfilePrintView';

interface TeacherStudentDetailModalProps {
  student: StudentFullRecord | null;
  currentUser: UserAccount;
  teacherNames?: string[];
  onClose: () => void;
  onSaveReview?: (
    studentUserId: string,
    payload: { status: ApplicationStatus; advisorComment: string }
  ) => Promise<void>;
  onChangeStatusColor?: (
    studentUserId: string,
    color: StudentStatusColor
  ) => Promise<void>;
  onReviewVolunteer?: (
    volunteerId: string,
    approvalStatus: 'approved' | 'rejected',
    hours: number
  ) => Promise<void>;
  onOpenPrintModal?: (student: StudentFullRecord) => void;
}

function AttachmentGallery({
  title,
  files,
}: {
  title: string;
  files?: UploadedFileMeta[];
}) {
  const list = files || [];
  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
        <span className="font-semibold text-[#334155] dark:text-[#CBD5E1]">{title}:</span> ยังไม่ได้แนบไฟล์
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-3 space-y-2">
      <p className="text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
        {title} ({list.length})
      </p>
      <div className="flex flex-wrap gap-2.5">
        {list.map((file) => {
          const isPdf =
            file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
          if (isPdf) {
            return (
              <a
                key={file.id}
                href={file.driveWebViewLink || file.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] dark:border-[#1D4ED8]/60 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[160px] truncate">{file.name}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            );
          }
          return (
            <div key={file.id} className="w-24 space-y-1">
              <DriveImage
                src={file.url}
                driveFileId={file.driveFileId}
                alt={file.name}
                className="h-20 w-24 rounded-lg border border-[#CBD5E1] dark:border-[#334155] object-cover"
              />
              <p className="truncate text-[10px] text-[#64748B] dark:text-[#94A3B8]">{file.name}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TeacherStudentDetailModal({
  student,
  currentUser,
  teacherNames,
  onClose,
  onSaveReview,
  onChangeStatusColor,
  onReviewVolunteer,
  onOpenPrintModal,
}: TeacherStudentDetailModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const pdfSheetRef = useRef<HTMLDivElement | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ApplicationStatus>('reviewing');
  const [advisorComment, setAdvisorComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [savingColor, setSavingColor] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [renderPrintSheet, setRenderPrintSheet] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!student) return;
    setReviewStatus(student.application?.status || 'reviewing');
    setAdvisorComment(student.application?.advisorComment || '');
    setLocalError(null);
  }, [student?.user.id, student?.application?.status, student?.application?.advisorComment]);

  useEffect(() => {
    if (!student) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const { user, basicInfo, application, grades, volunteers } = student;
  const effectiveName = application?.fullName || basicInfo.fullName || user.fullName;
  const effectiveStudentId =
    application?.studentId || basicInfo.studentId || user.studentId || user.username;
  const effectiveYear = application?.academicYear || basicInfo.academicYear;
  const effectiveLevel = application?.yearLevel || basicInfo.yearLevel;
  const statusColor = resolveStudentStatusColor(student);
  const colorMeta = getStudentStatusColorMeta(statusColor);
  const appStatusMeta = getApplicationStatusMeta(application?.status);
  const volSummary = calculateApprovedVolunteerHours(volunteers);
  const schItems =
    basicInfo.hasOtherScholarship === 'ได้รับทุน'
      ? sanitizeReceivedScholarships(basicInfo.receivedScholarships, basicInfo.otherScholarshipDetail)
      : [];

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    setRenderPrintSheet(true);
    setLocalError(null);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      if (!pdfSheetRef.current) {
        throw new Error('ไม่สามารถเตรียมหน้าเอกสาร PDF ได้ กรุณาลองใหม่อีกครั้ง');
      }
      const filename = buildStudentProfilePdfFilename(effectiveStudentId, effectiveYear);
      await exportElementToPdf(pdfSheetRef.current, filename, {
        orientation: 'portrait',
        fitAllColumns: true,
      });
    } catch (err) {
      setLocalError((err as Error).message || 'ไม่สามารถสร้างไฟล์ PDF ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setDownloadingPdf(false);
      setRenderPrintSheet(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (!onSaveReview || savingReview) return;
    setSavingReview(true);
    setLocalError(null);
    try {
      await onSaveReview(user.id, { status: reviewStatus, advisorComment });
    } catch (err) {
      setLocalError((err as Error).message || 'ไม่สามารถบันทึกผลการพิจารณาได้');
    } finally {
      setSavingReview(false);
    }
  };

  const handleColorTag = async (nextColor: StudentStatusColor) => {
    if (!onChangeStatusColor || savingColor) return;
    setSavingColor(true);
    setLocalError(null);
    try {
      await onChangeStatusColor(user.id, nextColor);
    } catch (err) {
      setLocalError((err as Error).message || 'ไม่สามารถอัปเดตสถานะสีได้');
    } finally {
      setSavingColor(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-student-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-3 sm:p-6"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ willChange: 'transform, opacity' }}
        className="flex max-h-[92vh] sm:max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
      >
        {/* Top Header */}
        <div className="shrink-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {basicInfo.profilePhoto?.url ? (
              <DriveImage
                src={basicInfo.profilePhoto.url}
                driveFileId={basicInfo.profilePhoto.driveFileId}
                alt={effectiveName}
                className="h-14 w-12 shrink-0 rounded-xl border border-[#CBD5E1] dark:border-[#334155] object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1E3A8A] text-white font-display font-bold">
                {effectiveName.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="teacher-student-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate"
                >
                  {effectiveName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${colorMeta.badgeClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${colorMeta.dotClass}`} />
                  <span>{colorMeta.label}</span>
                </span>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                รหัสนักศึกษา {effectiveStudentId} · {effectiveLevel} · ปีการศึกษา {effectiveYear} ·{' '}
                {appStatusMeta.label}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] dark:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] dark:hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{downloadingPdf ? 'กำลังสร้าง PDF...' : 'ดาวน์โหลดเป็นไฟล์ PDF'}</span>
            </button>
            {onOpenPrintModal && (
              <button
                type="button"
                onClick={() => onOpenPrintModal(student)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF6FF] dark:hover:bg-[#334155]"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ดูหน้าพิมพ์ A4</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างประวัตินักศึกษา"
              className="rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] p-2 text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#334155]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Unified Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-6 text-sm text-[#0F172A] dark:text-[#E2E8F0]">
          {localError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-rose-800 dark:text-rose-200"
            >
              {localError}
            </div>
          )}

          {/* 1-Click Color Tag Bar (Admin / Teacher) */}
          {onChangeStatusColor && (
            <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1E3A8A] dark:text-[#60A5FA]" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  ตั้งค่าแถบสีสถานะนักศึกษา (ซิงก์ลง Google Sheets ทันที):
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['red', 'yellow', 'green'] as StudentStatusColor[]).map((c) => {
                  const meta = getStudentStatusColorMeta(c);
                  const active = statusColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={savingColor}
                      onClick={() => handleColorTag(c)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? `${meta.badgeClass} ring-2 ring-[#2563EB]`
                          : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Personal & Academic + Family Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA] border-b border-[#DCE6F2] dark:border-[#1E293B] pb-2">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <h3 className="font-display font-bold text-sm">ข้อมูลส่วนตัวและการศึกษา</h3>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <p><strong>GPAX:</strong> {application?.gpax || basicInfo.gpax || '-'}</p>
                <p><strong>เกรดเทอม 1 / 2:</strong> {basicInfo.gpaTerm1 || '-'} / {basicInfo.gpaTerm2 || '-'}</p>
                <p><strong>เบอร์โทร:</strong> {application?.phone || basicInfo.phone || '-'}</p>
                <p><strong>อีเมล:</strong> {basicInfo.email || user.email || '-'}</p>
                <p><strong>กยศ.:</strong> {basicInfo.hasStudentLoan} {basicInfo.studentLoanYear}</p>
                <p><strong>ค่าใช้จ่าย/เดือน:</strong> {application?.monthlyExpenses || basicInfo.monthlyAllowance || '-'} บาท</p>
                <p><strong>โรคประจำตัว:</strong> {basicInfo.hasChronicDisease} {basicInfo.chronicDiseaseDetail}</p>
                <p><strong>ทำงานพาร์ทไทม์:</strong> {basicInfo.hasPartTimeJob} {basicInfo.partTimeJobDetail}</p>
              </div>
              <p className="text-xs">
                <strong>ที่อยู่ตามทะเบียนบ้าน:</strong>{' '}
                {formatStructuredAddress(application?.registeredAddress, basicInfo.registeredAddress)}
              </p>
              <p className="text-xs">
                <strong>ที่อยู่ปัจจุบัน:</strong>{' '}
                {formatStructuredAddress(application?.currentAddress, basicInfo.currentAddress)}
              </p>
            </section>

            <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA] border-b border-[#DCE6F2] dark:border-[#1E293B] pb-2">
                <Users className="h-4 w-4" aria-hidden="true" />
                <h3 className="font-display font-bold text-sm">ข้อมูลครอบครัวและที่อยู่อาศัย</h3>
              </div>
              <div className="space-y-1.5 text-xs">
                <p>
                  <strong>บิดา:</strong> {application?.father?.fullName || basicInfo.father.fullName || '-'} ·{' '}
                  {application?.father?.occupation || basicInfo.father.occupation || '-'} (รายได้{' '}
                  {application?.father?.monthlyIncome || basicInfo.father.monthlyIncome || '0'} บ./ด.)
                </p>
                <p>
                  <strong>มารดา:</strong> {application?.mother?.fullName || basicInfo.mother.fullName || '-'} ·{' '}
                  {application?.mother?.occupation || basicInfo.mother.occupation || '-'} (รายได้{' '}
                  {application?.mother?.monthlyIncome || basicInfo.mother.monthlyIncome || '0'} บ./ด.)
                </p>
                {(application?.guardian?.fullName || basicInfo.guardian?.fullName) && (
                  <p>
                    <strong>ผู้ปกครอง:</strong>{' '}
                    {application?.guardian?.fullName || basicInfo.guardian?.fullName} (
                    {application?.guardian?.relationship || basicInfo.guardian?.relationship || 'ผู้ดูแล'}) · รายได้{' '}
                    {application?.guardian?.monthlyIncome || basicInfo.guardian?.monthlyIncome || '0'} บ./ด.
                  </p>
                )}
                <p>
                  <strong>สถานภาพบิดา-มารดา:</strong>{' '}
                  {application?.parentsMaritalStatus || basicInfo.parentsMaritalStatus}{' '}
                  {application?.parentsMaritalStatusOther || basicInfo.parentsMaritalStatusOther}
                </p>
                <p>
                  <strong>พักอาศัยอยู่กับ:</strong>{' '}
                  {application?.currentlyLivingWith ||
                    (basicInfo.livingWith === 'อื่นๆ' ? basicInfo.livingWithOther : basicInfo.livingWith) ||
                    '-'} · จำนวนสมาชิก {application?.householdMembersCount || basicInfo.familyMemberCount || '-'} คน
                </p>
                <p>
                  <strong>ลักษณะที่อยู่อาศัย:</strong> {application?.housingStatus || '-'}{' '}
                  {application?.housingStatusOther || ''}
                </p>
              </div>
            </section>
          </div>

          {/* Scholarships & Necessity */}
          <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA] border-b border-[#DCE6F2] dark:border-[#1E293B] pb-2">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <h3 className="font-display font-bold text-sm">ทุนการศึกษาที่ได้รับ &amp; เหตุผลความจำเป็น</h3>
            </div>
            <div>
              <strong>ทุนการศึกษาที่ได้รับ:</strong>{' '}
              {basicInfo.hasOtherScholarship === 'ได้รับทุน' ? (
                schItems.length > 0 ? (
                  <ul className="mt-1 list-disc pl-5 space-y-0.5">
                    {schItems.map((item) => (
                      <li key={item.id}>
                        {item.name}
                        {item.provider ? ` (${item.provider})` : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  formatReceivedScholarshipsText(basicInfo) || 'ได้รับทุน'
                )
              ) : (
                'ไม่ได้รับทุนอื่น'
              )}
            </div>
            <p>
              <strong>สภาพปัญหาทางการเงิน:</strong> {application?.financialProblemDetail || '-'}
            </p>
            <p>
              <strong>เหตุผลความจำเป็นในการขอรับทุน:</strong>{' '}
              {application?.scholarshipNecessityDetail || basicInfo.necessityReason || '-'}
            </p>
            <p>
              <strong>แผนการใช้ทุนที่คาดว่าจะได้รับ:</strong>{' '}
              {application?.expectedBenefitDetail || basicInfo.spendingPlan || '-'}
            </p>
          </section>

          {/* All Personal Documents & House Photos (Clickable Full-Screen Lightbox via DriveImage) */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA]">
              <Home className="h-4 w-4" aria-hidden="true" />
              <h3 className="font-display font-bold text-sm">
                เอกสารส่วนตัวและภาพถ่ายที่อยู่อาศัย (คลิกที่รูปเพื่อขยายเต็มจอ)
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <AttachmentGallery title="สำเนาบัตรประชาชน" files={basicInfo.idCardDocs} />
              <AttachmentGallery title="สำเนาทะเบียนบ้าน" files={basicInfo.houseRegDocs} />
              <AttachmentGallery
                title="ภาพถ่ายบ้านนอก-ในพร้อมผู้ปกครอง (ส่วนที่ 2)"
                files={basicInfo.housePhotos}
              />
              <AttachmentGallery
                title="ภาพภายในบ้าน (ใบสมัคร)"
                files={application?.indoorHousePhotos}
              />
              <AttachmentGallery
                title="ภาพภายในบ้านพร้อมครอบครัว"
                files={application?.indoorFamilyPhotos}
              />
              <AttachmentGallery
                title="ภาพภายนอกบ้าน (ใบสมัคร)"
                files={application?.outdoorHousePhotos}
              />
              <AttachmentGallery
                title="ภาพภายนอกบ้านพร้อมครอบครัว"
                files={application?.outdoorFamilyPhotos}
              />
            </div>
          </section>

          {/* Grades & Volunteer Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#DCE6F2] dark:border-[#1E293B] pb-2">
                <span className="font-display font-bold text-sm text-[#1E3A8A] dark:text-[#60A5FA]">
                  ผลการเรียน ({grades.length} รายการ)
                </span>
              </div>
              {grades.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8]">ยังไม่มีรายการผลการเรียน</p>
              ) : (
                <div className="space-y-2">
                  {grades.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-lg border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between tabular-nums">
                        <span className="font-semibold">
                          ปี {g.academicYear} · {g.yearLevel} · {g.semester}
                        </span>
                        <span className="font-bold text-[#1E3A8A] dark:text-[#60A5FA]">
                          GPA {g.gpa}
                        </span>
                      </div>
                      {g.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {g.attachments.map((att) =>
                            att.mimeType === 'application/pdf' ||
                            att.name.toLowerCase().endsWith('.pdf') ? (
                              <a
                                key={att.id}
                                href={att.driveWebViewLink || att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline"
                              >
                                <FileText className="h-3 w-3" />
                                <span>{att.name}</span>
                              </a>
                            ) : (
                              <DriveImage
                                key={att.id}
                                src={att.url}
                                driveFileId={att.driveFileId}
                                alt={att.name}
                                className="h-12 w-16 rounded border border-[#CBD5E1] dark:border-[#334155] object-cover"
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#DCE6F2] dark:border-[#1E293B] pb-2">
                <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[#1E3A8A] dark:text-[#60A5FA]">
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  <span>จิตอาสา ({volSummary.approvedHours} ชม. อนุมัติ)</span>
                </span>
              </div>
              {volunteers.length === 0 ? (
                <p className="text-[#64748B] dark:text-[#94A3B8]">ยังไม่มีบันทึกกิจกรรมจิตอาสา</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {volunteers.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-lg border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-2.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{v.activityTitle}</span>
                        <span className="tabular-nums text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {v.activityDate} · {v.hours} ชม.
                        </span>
                      </div>
                      <p className="text-[#475569] dark:text-[#CBD5E1]">{v.activityDetail}</p>
                      {v.photos.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {v.photos.map((p) => (
                            <DriveImage
                              key={p.id}
                              src={p.url}
                              driveFileId={p.driveFileId}
                              alt={p.name}
                              className="h-12 w-14 rounded border border-[#CBD5E1] dark:border-[#334155] object-cover"
                            />
                          ))}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {v.approvalStatus === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            อนุมัติแล้ว ({v.approvedHours} ชม.)
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-700 dark:text-amber-300">
                            {v.approvalStatus === 'rejected' ? 'ไม่อนุมัติ' : 'รอการอนุมัติ'}
                          </span>
                        )}
                        {onReviewVolunteer && v.approvalStatus !== 'approved' && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onReviewVolunteer(v.id, 'approved', v.hours)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>อนุมัติ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onReviewVolunteer(v.id, 'rejected', 0)}
                              className="inline-flex items-center gap-1 rounded border border-rose-300 px-2 py-1 text-[11px] font-medium text-rose-700 dark:border-rose-800 dark:text-rose-300"
                            >
                              <XCircle className="h-3 w-3" />
                              <span>ไม่อนุมัติ</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Advisor Review Controls */}
          {onSaveReview && (
            <section className="rounded-xl border border-[#BFDBFE] dark:border-[#1D4ED8]/60 bg-[#EFF6FF]/60 dark:bg-[#172554]/40 p-4 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#1E3A8A] dark:text-[#93C5FD]">
                พิจารณาทุนการศึกษาและแสดงความคิดเห็นจากอาจารย์
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="modal-rev-status"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1"
                  >
                    ผลการพิจารณา
                  </label>
                  <select
                    id="modal-rev-status"
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as ApplicationStatus)}
                    className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="submitted">ยื่นใบสมัครแล้ว</option>
                    <option value="reviewing">กำลังพิจารณา</option>
                    <option value="approved">อนุมัติทุนการศึกษา (ปลดล็อกจิตอาสา)</option>
                    <option value="needs_revision">ขอข้อมูล/เอกสารเพิ่มเติม</option>
                    <option value="rejected">ไม่ผ่านการพิจารณา</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor="modal-rev-comment"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1"
                  >
                    ความคิดเห็นถึงนักศึกษา
                  </label>
                  <input
                    id="modal-rev-comment"
                    type="text"
                    value={advisorComment}
                    onChange={(e) => setAdvisorComment(e.target.value)}
                    placeholder="พิมพ์ความคิดเห็นหรือข้อเสนอแนะถึงนักศึกษา..."
                    className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingReview}
                  onClick={handleReviewSubmit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] dark:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] dark:hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {savingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>บันทึกผลการพิจารณาทุน</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </motion.div>

      {/* Off-screen A4 Print Sheet — lazy-mounted only while generating PDF */}
      {renderPrintSheet && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 w-[794px] bg-white pointer-events-none opacity-100"
        >
          <StudentProfileA4Sheet
            record={student}
            currentUser={currentUser}
            teacherNames={teacherNames}
            orientation="portrait"
            sheetRef={pdfSheetRef}
            sheetId="teacher-modal-print-sheet"
          />
        </div>
      )}
    </div>
  );
}
