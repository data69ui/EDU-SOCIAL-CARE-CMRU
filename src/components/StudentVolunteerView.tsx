import { useState } from 'react';
import { Lock, HeartHandshake, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../services/api';
import type {
  AcademicYear,
  ScholarshipApplicationData,
  UploadedFileMeta,
  VolunteerRecord,
} from '../types/scholarship';
import {
  ACADEMIC_YEARS,
  calculateApprovedVolunteerHours,
  isVolunteerModuleUnlocked,
} from '../utils/scholarshipLogic';
import { DriveFileLink, DriveImage } from './DriveMedia';
import { FileUploadField } from './FileUploadField';
import { useSaveSuccess } from '../contexts/SaveSuccessContext';

interface StudentVolunteerViewProps {
  application: ScholarshipApplicationData | null;
  volunteers: VolunteerRecord[];
  defaultAcademicYear: AcademicYear;
  studentId?: string;
  onVolunteerAdded: (record: VolunteerRecord) => void;
  onGoToProgress: () => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F8FBFF] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:bg-white dark:focus:bg-[#0B1120] focus:outline-none transition-colors';

export function StudentVolunteerView({
  application,
  volunteers,
  defaultAcademicYear,
  studentId,
  onVolunteerAdded,
  onGoToProgress,
}: StudentVolunteerViewProps) {
  const { showSaveSuccess } = useSaveSuccess();
  const unlocked = isVolunteerModuleUnlocked(application);
  const summary = calculateApprovedVolunteerHours(volunteers);

  const [academicYear, setAcademicYear] = useState<AcademicYear>(defaultAcademicYear || '2569');
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDetail, setActivityDetail] = useState('');
  const [learnings, setLearnings] = useState('');
  const [hours, setHours] = useState('4');
  const [activityDate, setActivityDate] = useState('');
  const [dailyLifeApplication, setDailyLifeApplication] = useState('');
  const [photos, setPhotos] = useState<UploadedFileMeta[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  if (!unlocked) {
    return (
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-8 lg:p-12 text-center space-y-4 surface-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E3A8A] dark:text-[#60A5FA]">
          <Lock className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
          ส่วนที่ 4 ระบบจิตอาสาหลังได้รับทุนการศึกษา (ล็อกอยู่)
        </h2>
        <p className="mx-auto max-w-xl text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
          ระบบบันทึกกิจกรรมจิตอาสาจะเปิดให้ใช้งานอัตโนมัติก็ต่อเมื่อใบสมัครทุนการศึกษาของท่านได้รับการอนุมัติเรียบร้อยแล้ว
          กรุณาตรวจสอบสถานะการสมัครทุนได้ที่หน้าติดตามความคืบหน้า
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onGoToProgress}
            className="rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
          >
            ดูความคืบหน้าการสมัครทุน
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (photos.length < 3) {
      setFeedback({
        type: 'error',
        text: 'กรุณาแนบรูปภาพยืนยันการทำจิตอาสาอย่างน้อย 3 รูป (ขนาดไม่เกิน 3 MB ต่อไฟล์)',
      });
      return;
    }

    if (
      !activityDetail.trim() ||
      !learnings.trim() ||
      !activityDate ||
      !dailyLifeApplication.trim() ||
      Number(hours) <= 0
    ) {
      setFeedback({
        type: 'error',
        text: 'กรุณากรอกรายละเอียดกิจกรรม สิ่งที่ได้รับ จำนวนชั่วโมง วันที่ และแนวทางการประยุกต์ใช้ให้ครบถ้วน',
      });
      return;
    }

    setSaving(true);
    try {
      const res = await api.submitVolunteer({
        academicYear,
        activityTitle: activityTitle.trim() || activityDetail.slice(0, 48),
        activityDetail: activityDetail.trim(),
        learnings: learnings.trim(),
        hours: Number(hours),
        activityDate,
        dailyLifeApplication: dailyLifeApplication.trim(),
        photos,
      });
      onVolunteerAdded(res.volunteer);
      setActivityTitle('');
      setActivityDetail('');
      setLearnings('');
      setHours('4');
      setActivityDate('');
      setDailyLifeApplication('');
      setPhotos([]);
      const successMessage =
        'บันทึกกิจกรรมจิตอาสาเรียบร้อยแล้ว รออาจารย์ตรวจสอบและอนุมัติชั่วโมงจิตอาสา';
      setFeedback({
        type: 'success',
        text: successMessage,
      });
      showSaveSuccess(successMessage, 'บันทึกกิจกรรมจิตอาสาเสร็จสิ้นแล้ว');
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 surface-card">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            ส่วนที่ 4 ระบบจิตอาสาหลังได้รับทุนการศึกษา
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            แนบรูปภาพขั้นต่ำ 3 รูป (ขนาดไม่เกิน 3 MB ต่อไฟล์) พร้อมบันทึกสิ่งที่ได้เรียนรู้และชั่วโมงจิตอาสา
          </p>
        </div>

        <div className="flex gap-6 rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] px-5 py-3 text-sm tabular-nums">
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">อนุมัติแล้ว</p>
            <p className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {summary.approvedHours} ชม.
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">รอพิจารณา</p>
            <p className="font-display text-lg font-bold text-amber-700 dark:text-amber-400">
              {summary.pendingHours} ชม.
            </p>
          </div>
        </div>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="vol-title"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              ชื่อกิจกรรมจิตอาสา *
            </label>
            <input
              id="vol-title"
              type="text"
              value={activityTitle}
              onChange={(e) => setActivityTitle(e.target.value)}
              placeholder="เช่น ค่ายอาสาพัฒนาการอ่านวิชาสังคมศึกษา"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="vol-year"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              ปีการศึกษา
            </label>
            <select
              id="vol-year"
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
              htmlFor="vol-hours"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              ทั้งหมดกี่ชั่วโมง *
            </label>
            <input
              id="vol-hours"
              type="number"
              min="1"
              max="200"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="vol-date"
              className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
            >
              วันที่ทำจิตอาสา *
            </label>
            <input
              id="vol-date"
              type="date"
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="vol-detail"
            className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
          >
            รายละเอียดที่ทำจิตอาสา *
          </label>
          <textarea
            id="vol-detail"
            rows={3}
            value={activityDetail}
            onChange={(e) => setActivityDetail(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="vol-learn"
            className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
          >
            สิ่งที่ได้จากการทำจิตอาสา *
          </label>
          <textarea
            id="vol-learn"
            rows={2}
            value={learnings}
            onChange={(e) => setLearnings(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="vol-apply"
            className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1"
          >
            สามารถนำไปประยุกต์ใช้ในชีวิตประจำวันได้อย่างไร *
          </label>
          <textarea
            id="vol-apply"
            rows={2}
            value={dailyLifeApplication}
            onChange={(e) => setDailyLifeApplication(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <FileUploadField
          label="รูปภาพยืนยันการทำจิตอาสา (ขั้นต่ำ 3 รูป)"
          helperText="ขนาดไฟล์ไม่เกิน 3 MB ต่อไฟล์ รองรับ PDF, JPG, PNG และ WEBP"
          files={photos}
          onChange={setPhotos}
          maxSizeMB={3}
          allowPdf={true}
          minCount={3}
          studentId={studentId || application?.studentId}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
          >
            {saving ? 'กำลังส่งข้อมูล...' : 'ส่งบันทึกกิจกรรมจิตอาสา'}
          </button>
        </div>
      </form>

      {/* Submitted Volunteer History */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
        <div className="flex items-center gap-2 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <HeartHandshake className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ประวัติกิจกรรมจิตอาสา ({volunteers.length} กิจกรรม)
          </h3>
        </div>

        {volunteers.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] py-4">
            ยังไม่มีบันทึกกิจกรรมจิตอาสา
          </p>
        ) : (
          <div className="space-y-4">
            {volunteers.map((vol) => (
              <article
                key={vol.id}
                className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/60 dark:bg-[#0F172A]/70 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                    {vol.activityTitle}
                  </h4>
                  <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                    {vol.approvalStatus === 'approved' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        อนุมัติแล้ว ({vol.approvedHours} ชั่วโมง)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        รออาจารย์อนุมัติ ({vol.hours} ชั่วโมง)
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  วันที่ทำกิจกรรม: {vol.activityDate} · ปีการศึกษา {vol.academicYear}
                </p>
                <p className="text-sm text-[#1E293B] dark:text-[#CBD5E1]">{vol.activityDetail}</p>
                {vol.photos && vol.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {vol.photos.map((photo) =>
                      photo.mimeType.startsWith('image/') ? (
                        <DriveImage
                          key={photo.id}
                          src={photo.url}
                          driveFileId={photo.driveFileId}
                          alt={photo.name}
                          className="h-14 w-14 rounded-lg border border-[#DCE6F2] dark:border-[#334155] object-cover"
                        />
                      ) : (
                        <DriveFileLink key={photo.id} file={photo} />
                      )
                    )}
                  </div>
                )}
                {vol.advisorNote && (
                  <p className="text-xs text-[#1E3A8A] dark:text-[#93C5FD] font-medium">
                    ความเห็นอาจารย์: {vol.advisorNote}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
