import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { api } from '../services/api';
import type {
  AcademicYear,
  GradeRecord,
  SemesterType,
  UploadedFileMeta,
  YearLevel,
} from '../types/scholarship';
import { ACADEMIC_YEARS, YEAR_LEVELS } from '../utils/scholarshipLogic';
import { DriveFileLink } from './DriveMedia';
import { FileUploadField } from './FileUploadField';
import { useSaveSuccess } from '../contexts/SaveSuccessContext';

interface StudentGradesViewProps {
  grades: GradeRecord[];
  defaultAcademicYear: AcademicYear;
  defaultYearLevel: YearLevel;
  studentId?: string;
  onGradeSaved: (grade: GradeRecord) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F8FBFF] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:bg-white dark:focus:bg-[#0B1120] focus:outline-none transition-colors';

export function StudentGradesView({
  grades,
  defaultAcademicYear,
  defaultYearLevel,
  studentId,
  onGradeSaved,
}: StudentGradesViewProps) {
  const { showSaveSuccess } = useSaveSuccess();
  const [academicYear, setAcademicYear] = useState<AcademicYear>(defaultAcademicYear || '2569');
  const [yearLevel, setYearLevel] = useState<YearLevel>(defaultYearLevel || 'ปี 1');
  const [semester, setSemester] = useState<SemesterType>('ภาคเรียนที่ 1');
  const [gpa, setGpa] = useState('');
  const [attachments, setAttachments] = useState<UploadedFileMeta[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!gpa.trim()) {
      setFeedback({ type: 'error', text: 'กรุณากรอกเกรดเฉลี่ยประจำภาคเรียน' });
      return;
    }

    if (attachments.length < 2) {
      setFeedback({
        type: 'error',
        text: 'กรุณาแนบหลักฐานแสดงผลการเรียนอย่างน้อย 2 รูปภาพ/ไฟล์ (ขนาดไม่เกิน 3 MB ต่อไฟล์)',
      });
      return;
    }

    setSaving(true);
    try {
      const res = await api.saveGradeRecord({
        academicYear,
        yearLevel,
        semester,
        gpa: gpa.trim(),
        attachments,
      });
      onGradeSaved(res.grade);
      setGpa('');
      setAttachments([]);
      const successMessage = `บันทึกผลการเรียน ${semester} ปีการศึกษา ${academicYear} เรียบร้อยแล้ว ข้อมูลถูกจัดเก็บแยกภาคเรียนให้อาจารย์และผู้ดูแลระบบตรวจสอบ`;
      setFeedback({
        type: 'success',
        text: successMessage,
      });
      showSaveSuccess(successMessage, 'บันทึกผลการเรียนเสร็จสิ้นแล้ว');
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 surface-card">
        <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
          บันทึกใบแสดงผลการเรียน (ภาคเรียนที่ 1 และ ภาคเรียนที่ 2)
        </h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          ระบบจัดเก็บผลการเรียนทั้ง 2 ภาคเรียนแยกกัน โดยข้อมูลภาคเรียนที่ 1 จะยังคงอยู่ในระบบของอาจารย์เสมอเมื่อบันทึกภาคเรียนที่ 2
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
              : 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="grd-year"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              เลือกปีการศึกษา *
            </label>
            <select
              id="grd-year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
              className={INPUT_CLASS}
            >
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="grd-level"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              เลือกชั้นปี *
            </label>
            <select
              id="grd-level"
              value={yearLevel}
              onChange={(e) => setYearLevel(e.target.value as YearLevel)}
              className={INPUT_CLASS}
            >
              {YEAR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="grd-sem"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              ภาคเรียน *
            </label>
            <select
              id="grd-sem"
              value={semester}
              onChange={(e) => setSemester(e.target.value as SemesterType)}
              className={INPUT_CLASS}
            >
              <option value="ภาคเรียนที่ 1">ภาคเรียนที่ 1</option>
              <option value="ภาคเรียนที่ 2">ภาคเรียนที่ 2</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="grd-gpa"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              เกรดเฉลี่ยประจำภาคเรียน *
            </label>
            <input
              id="grd-gpa"
              type="text"
              value={gpa}
              onChange={(e) => setGpa(e.target.value)}
              placeholder="เช่น 3.65"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <FileUploadField
          label="แนบหลักฐานใบแสดงผลการเรียน (ขั้นต่ำ 2 รูป)"
          helperText="ขนาดไฟล์ไม่เกิน 3 MB ต่อไฟล์ รองรับ PDF, JPG, PNG และ WEBP"
          files={attachments}
          onChange={setAttachments}
          maxSizeMB={3}
          allowPdf={true}
          minCount={2}
          studentId={studentId}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
          >
            {saving ? 'กำลังบันทึก...' : 'บันทึกใบแสดงผลการเรียน'}
          </button>
        </div>
      </form>

      {/* Preserved Term 1 & Term 2 Records */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
        <div className="flex items-center gap-2 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <BookOpenCheck className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ประวัติผลการเรียนที่บันทึกไว้ ({grades.length} รายการ)
          </h3>
        </div>

        {grades.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] py-4">
            ยังไม่มีประวัติการส่งใบแสดงผลการเรียน กรุณาบันทึกข้อมูลด้านบน
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E2ECF7] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-2.5 pr-4 font-semibold">ปีการศึกษา</th>
                  <th className="py-2.5 pr-4 font-semibold">ชั้นปี</th>
                  <th className="py-2.5 pr-4 font-semibold">ภาคเรียน</th>
                  <th className="py-2.5 pr-4 font-semibold">GPA</th>
                  <th className="py-2.5 pr-4 font-semibold">หลักฐาน</th>
                  <th className="py-2.5 font-semibold">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF4FA] dark:divide-[#1E293B] text-[#0F172A] dark:text-[#E2E8F0]">
                {grades.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]/60">
                    <td className="py-3 pr-4 tabular-nums font-medium">{g.academicYear}</td>
                    <td className="py-3 pr-4">{g.yearLevel}</td>
                    <td className="py-3 pr-4">{g.semester}</td>
                    <td className="py-3 pr-4 font-bold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                      {g.gpa}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-2">
                        {g.attachments.map((att) => (
                          <DriveFileLink key={att.id} file={att} />
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {g.uploadedByName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
