import { useState } from 'react';
import { CheckCircle2, FileUp, Home, IdCard, Save, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import type { BasicInfoData, UploadedFileMeta } from '../types/scholarship';
import { FileUploadField } from './FileUploadField';
import { useSaveSuccess } from '../contexts/SaveSuccessContext';

interface StudentDocumentsViewProps {
  basicInfo: BasicInfoData;
  onUpdated: (next: BasicInfoData) => void;
  onGoToApplication?: () => void;
}

export function StudentDocumentsView({
  basicInfo,
  onUpdated,
  onGoToApplication,
}: StudentDocumentsViewProps) {
  const { showSaveSuccess } = useSaveSuccess();
  const [idCardDocs, setIdCardDocs] = useState<UploadedFileMeta[]>(
    basicInfo.idCardDocs || []
  );
  const [houseRegDocs, setHouseRegDocs] = useState<UploadedFileMeta[]>(
    basicInfo.houseRegDocs || []
  );
  const [housePhotos, setHousePhotos] = useState<UploadedFileMeta[]>(
    basicInfo.housePhotos || []
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const studentId = basicInfo.studentId;

  const persistDocuments = async (
    nextIdCard: UploadedFileMeta[],
    nextHouseReg: UploadedFileMeta[],
    nextHousePhotos: UploadedFileMeta[],
    showModal = false
  ) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.savePersonalDocuments({
        idCardDocs: nextIdCard,
        houseRegDocs: nextHouseReg,
        housePhotos: nextHousePhotos,
      });
      onUpdated(res.basicInfo);
      if (showModal) {
        const msg = 'บันทึกเอกสารส่วนตัวทั้งหมดลง Google Drive และ Google Sheets เรียบร้อยแล้ว';
        setFeedback({ type: 'success', text: msg });
        showSaveSuccess(msg, 'บันทึกเอกสารส่วนตัวเสร็จสิ้น');
      }
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const totalFiles = idCardDocs.length + houseRegDocs.length + housePhotos.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 surface-card">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            ส่วนที่ 2 เอกสารส่วนตัว
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            แนบสำเนาบัตรประชาชน สำเนาทะเบียนบ้าน และภาพถ่ายนอกบ้าน-ในบ้านพร้อมผู้ปกครอง (คลิกที่รูปเพื่อขยายเต็มจอได้ทันที)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E293B] px-3 py-2 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>แนบแล้วทั้งหมด {totalFiles} ไฟล์</span>
          </span>
          {onGoToApplication && (
            <button
              type="button"
              onClick={onGoToApplication}
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors"
            >
              ไปส่วนที่ 3: กรอกใบสมัครทุน
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
              : 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 2.1 สำเนาบัตรประชาชน */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
        <div className="flex items-center gap-2 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <IdCard className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            2.1 สำเนาบัตรประชาชน
          </h3>
        </div>
        <FileUploadField
          label="อัปโหลดสำเนาบัตรประชาชน (นักศึกษา / ผู้ปกครอง)"
          helperText="รองรับไฟล์ภาพ JPG, PNG, WEBP หรือ PDF ขนาดไม่เกิน 3 MB ต่อไฟล์"
          files={idCardDocs}
          onChange={(next) => {
            setIdCardDocs(next);
            void persistDocuments(next, houseRegDocs, housePhotos, false);
          }}
          maxSizeMB={3}
          allowPdf={true}
          minCount={1}
          studentId={studentId}
        />
      </section>

      {/* 2.2 สำเนาทะเบียนบ้าน */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
        <div className="flex items-center gap-2 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <FileUp className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            2.2 สำเนาทะเบียนบ้าน
          </h3>
        </div>
        <FileUploadField
          label="อัปโหลดสำเนาทะเบียนบ้าน"
          helperText="รองรับไฟล์ภาพ JPG, PNG, WEBP หรือ PDF ขนาดไม่เกิน 3 MB ต่อไฟล์"
          files={houseRegDocs}
          onChange={(next) => {
            setHouseRegDocs(next);
            void persistDocuments(idCardDocs, next, housePhotos, false);
          }}
          maxSizeMB={3}
          allowPdf={true}
          minCount={1}
          studentId={studentId}
        />
      </section>

      {/* 2.3 ภาพถ่ายนอกบ้าน-ในบ้านพร้อมผู้ปกครอง */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
        <div className="flex items-center gap-2 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <Home className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            2.3 ภาพถ่ายนอกบ้าน - ในบ้าน พร้อมผู้ปกครอง
          </h3>
        </div>
        <FileUploadField
          label="อัปโหลดภาพถ่ายนอกบ้านและในบ้านพร้อมผู้ปกครอง (อย่างน้อย 2 รูป)"
          helperText="เห็นบริเวณนอกบ้าน ภายในบ้าน และผู้ปกครองชัดเจน · รองรับ JPG, PNG, WEBP หรือ PDF สูงสุด 3 MB/ไฟล์"
          files={housePhotos}
          onChange={(next) => {
            setHousePhotos(next);
            void persistDocuments(idCardDocs, houseRegDocs, next, false);
          }}
          maxSizeMB={3}
          allowPdf={true}
          minCount={2}
          studentId={studentId}
        />
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={() => void persistDocuments(idCardDocs, houseRegDocs, housePhotos, true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors disabled:opacity-60"
        >
          <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{saving ? 'กำลังบันทึก...' : 'บันทึกเอกสารส่วนตัวทั้งหมด'}</span>
        </button>
      </div>
    </div>
  );
}
