import { CheckCircle2, Clock, MessageSquareText, Lock, Unlock } from 'lucide-react';
import type {
  BasicInfoData,
  GradeRecord,
  ScholarshipApplicationData,
  VolunteerRecord,
} from '../types/scholarship';
import {
  calculateApprovedVolunteerHours,
  getApplicationStatusMeta,
  isVolunteerModuleUnlocked,
} from '../utils/scholarshipLogic';

interface StudentProgressViewProps {
  basicInfo: BasicInfoData;
  application: ScholarshipApplicationData | null;
  grades: GradeRecord[];
  volunteers: VolunteerRecord[];
  onNavigate: (tab: 'basic' | 'documents' | 'application' | 'grades' | 'volunteer') => void;
}

export function StudentProgressView({
  basicInfo,
  application,
  grades,
  volunteers,
  onNavigate,
}: StudentProgressViewProps) {
  const statusMeta = getApplicationStatusMeta(application?.status);
  const unlocked = isVolunteerModuleUnlocked(application);
  const volSummary = calculateApprovedVolunteerHours(volunteers);

  const steps = [
    {
      num: 1,
      title: 'ยินยอม PDPA & บันทึกข้อมูลพื้นฐาน',
      done: basicInfo.pdpaConsented && !basicInfo.isDraft,
    },
    {
      num: 2,
      title: 'ยื่นใบสมัครทุนการศึกษา',
      done: Boolean(application && application.status !== 'draft'),
    },
    {
      num: 3,
      title: 'อาจารย์ตรวจสอบคุณสมบัติ',
      done: Boolean(
        application && ['reviewing', 'approved', 'rejected'].includes(application.status)
      ),
    },
    {
      num: 4,
      title: 'ผลการพิจารณาทุน & เปิดระบบจิตอาสา',
      done: application?.status === 'approved',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 surface-card">
        <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
          ติดตามความคืบหน้าการสมัครทุนการศึกษา
        </h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          ตรวจสอบสถานะการพิจารณาทุน ความคิดเห็นจากอาจารย์ที่ปรึกษา และสิทธิ์การเข้าใช้งานระบบจิตอาสา
        </p>
      </div>

      {/* Main Status Summary */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-6 surface-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-5">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">สถานะปัจจุบัน</p>
            <h3 className="font-display text-2xl font-bold text-[#1E3A8A] dark:text-[#93C5FD] mt-0.5">
              {statusMeta.label}
            </h3>
            <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-1">
              {statusMeta.description}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] px-4 py-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {unlocked ? (
                <>
                  <Unlock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-700 dark:text-emerald-400">
                    ระบบจิตอาสา: เปิดใช้งานแล้ว
                  </span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span className="text-amber-700 dark:text-amber-400">
                    ระบบจิตอาสา: ล็อก (รอการอนุมัติทุน)
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
              ชั่วโมงจิตอาสาที่อนุมัติแล้ว: {volSummary.approvedHours} ชั่วโมง
            </p>
          </div>
        </div>

        {/* 4-Step Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`rounded-xl border p-4 ${
                s.done
                  ? 'border-[#2563EB]/50 dark:border-[#38BDF8]/50 bg-[#EFF6FF] dark:bg-[#1E293B]'
                  : 'border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/60 dark:bg-[#0F172A]/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                  ขั้นตอนที่ {s.num}
                </span>
                {s.done ? (
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Clock className="h-4 w-4 text-[#94A3B8] dark:text-[#64748B]" aria-hidden="true" />
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {s.title}
              </p>
            </div>
          ))}
        </div>

        {/* Advisor Comment */}
        <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] p-5 space-y-2">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ความคิดเห็นและข้อเสนอแนะจากอาจารย์</span>
          </div>
          {application?.advisorComment ? (
            <div className="space-y-1 text-sm text-[#1E293B] dark:text-[#E2E8F0]">
              <p>{application.advisorComment}</p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                ผู้พิจารณา: {application.reviewedBy || 'อาจารย์ประจำสาขา'} ·{' '}
                {application.reviewedAt
                  ? new Date(application.reviewedAt).toLocaleDateString('th-TH')
                  : ''}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              ยังไม่มีความคิดเห็นเพิ่มเติมจากอาจารย์ผู้พิจารณา
            </p>
          )}
        </div>

        {/* Action Links */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('basic')}
            className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
          >
            1. ข้อมูลพื้นฐาน
          </button>
          <button
            type="button"
            onClick={() => onNavigate('documents')}
            className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
          >
            2. เอกสารส่วนตัว
          </button>
          <button
            type="button"
            onClick={() => onNavigate('application')}
            className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
          >
            3. ใบสมัครทุน ({application?.status || 'ยังไม่สมัคร'})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('grades')}
            className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
          >
            บันทึกผลการเรียน ({grades.length} รายการ)
          </button>
          {unlocked && (
            <button
              type="button"
              onClick={() => onNavigate('volunteer')}
              className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
            >
              4. ไปบันทึกกิจกรรมจิตอาสา
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
