import { useEffect, useRef, useState, type SetStateAction } from 'react';
import {
  Edit3,
  Award,
  CheckCircle2,
  X,
  Trash2,
  AlertTriangle,
  FileUp,
  FileSpreadsheet,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { api } from '../services/api';
import type { BasicInfoData, ParentInfo } from '../types/scholarship';
import {
  ACADEMIC_YEARS,
  SCHOLARSHIP_PRESET_OPTIONS,
  YEAR_LEVELS,
  buildReceivedScholarshipsFromChecklist,
  extractScholarshipChecklistState,
  formatReceivedScholarshipsText,
  sanitizeReceivedScholarships,
} from '../utils/scholarshipLogic';
import { FileUploadField } from './FileUploadField';
import { DriveImage } from './DriveMedia';
import { PdpaConsentModal } from './PdpaConsentModal';
import { useSaveSuccess } from '../contexts/SaveSuccessContext';

interface StudentBasicInfoFormProps {
  basicInfo: BasicInfoData;
  draftBasicInfo?: BasicInfoData | null;
  onDraftChange?: (draft: BasicInfoData | null) => void;
  onUpdated: (next: BasicInfoData) => void;
  onGoToDocuments?: () => void;
  onGoToApplication: () => void;
  onDeleteAccount?: () => Promise<void>;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F8FBFF] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:bg-white dark:focus:bg-[#0B1120] focus:outline-none transition-colors';

const CARD_INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none transition-colors';

function ParentFieldsGroup({
  title,
  value,
  onChange,
  required = true,
  showRelationship = false,
  relationshipValue = '',
  onRelationshipChange,
}: {
  title: string;
  value: ParentInfo;
  onChange: (next: ParentInfo) => void;
  required?: boolean;
  showRelationship?: boolean;
  relationshipValue?: string;
  onRelationshipChange?: (val: string) => void;
}) {
  return (
    <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/70 dark:bg-[#0F172A]/70 p-5 space-y-4">
      <h4 className="font-display text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">{title}</h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            ชื่อ-นามสกุล {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.fullName}
            onChange={(e) => onChange({ ...value, fullName: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            สถานภาพ {required ? '*' : ''}
          </label>
          <select
            value={value.status}
            onChange={(e) =>
              onChange({
                ...value,
                status: e.target.value as ParentInfo['status'],
              })
            }
            className={CARD_INPUT_CLASS}
          >
            <option value="">-- เลือก --</option>
            <option value="ยังมีชีวิตอยู่">ยังมีชีวิตอยู่</option>
            <option value="ถึงแก่กรรม">ถึงแก่กรรม</option>
          </select>
        </div>

        {showRelationship && (
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
              ความสัมพันธ์กับผู้ปกครอง
            </label>
            <input
              type="text"
              value={relationshipValue}
              onChange={(e) => onRelationshipChange?.(e.target.value)}
              placeholder="เช่น ป้า, ลุง, ยาย"
              className={CARD_INPUT_CLASS}
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            อายุ {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.age}
            onChange={(e) => onChange({ ...value, age: e.target.value })}
            className={`${CARD_INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            อาชีพ {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.occupation}
            onChange={(e) => onChange({ ...value, occupation: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            สถานที่ทำงาน {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.workplace}
            onChange={(e) => onChange({ ...value, workplace: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            รายได้ต่อเดือน (บาท) {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.monthlyIncome}
            onChange={(e) => onChange({ ...value, monthlyIncome: e.target.value })}
            className={`${CARD_INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            เบอร์โทรศัพท์ {required ? '*' : ''}
          </label>
          <input
            type="text"
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            className={`${CARD_INPUT_CLASS} tabular-nums`}
          />
        </div>
      </div>
    </div>
  );
}

export function StudentBasicInfoForm({
  basicInfo,
  draftBasicInfo,
  onDraftChange,
  onUpdated,
  onGoToDocuments,
  onGoToApplication,
  onDeleteAccount,
}: StudentBasicInfoFormProps) {
  const initialSource = draftBasicInfo || basicInfo;
  const initialChecklist = extractScholarshipChecklistState(
    initialSource.hasOtherScholarship === 'ได้รับทุน' ? initialSource.receivedScholarships : [],
    initialSource.hasOtherScholarship === 'ได้รับทุน' ? initialSource.otherScholarshipDetail : ''
  );

  const [form, setFormState] = useState<BasicInfoData>(() => ({
    ...initialSource,
    receivedScholarships:
      initialSource.hasOtherScholarship === 'ได้รับทุน'
        ? sanitizeReceivedScholarships(
            initialSource.receivedScholarships,
            initialSource.otherScholarshipDetail
          )
        : [],
  }));

  const [selectedPresets, setSelectedPresets] = useState<string[]>(initialChecklist.selectedPresets);
  const [hasOtherScholarshipOption, setHasOtherScholarshipOption] = useState<boolean>(
    initialChecklist.hasOther
  );
  const [otherScholarshipText, setOtherScholarshipText] = useState<string>(
    initialChecklist.otherText
  );

  const isDirtyRef = useRef(Boolean(draftBasicInfo));
  const setForm = (updater: SetStateAction<BasicInfoData>) => {
    isDirtyRef.current = true;
    setFormState(updater);
  };
  useEffect(() => {
    if (isDirtyRef.current) {
      onDraftChange?.(form);
    }
  }, [form]);

  const { showSaveSuccess } = useSaveSuccess();
  const prefersReducedMotion = useReducedMotion();
  const [isEditing, setIsEditing] = useState<boolean>(
    Boolean(draftBasicInfo) || basicInfo.isDraft || !basicInfo.savedAt
  );
  const [showGpaModal, setShowGpaModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!showGpaModal && !showDeleteConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showGpaModal) setShowGpaModal(false);
        else if (showDeleteConfirm && !deletingAccount) setShowDeleteConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGpaModal, showDeleteConfirm, deletingAccount]);

  const applyScholarshipChecklist = (
    nextPresets: string[],
    nextHasOther: boolean,
    nextOtherText: string
  ) => {
    setSelectedPresets(nextPresets);
    setHasOtherScholarshipOption(nextHasOther);
    setOtherScholarshipText(nextOtherText);

    const nextItems = buildReceivedScholarshipsFromChecklist(
      nextPresets,
      nextHasOther,
      nextOtherText
    );
    const hasAnyChecked = nextPresets.length > 0 || nextHasOther;
    const summaryText = nextItems.map((s) => s.name).join(', ');

    setForm((prev) => ({
      ...prev,
      hasOtherScholarship: hasAnyChecked ? 'ได้รับทุน' : 'ไม่ได้รับทุน',
      receivedScholarships: nextItems,
      otherScholarshipDetail: summaryText,
    }));
  };

  const handleTogglePreset = (option: string) => {
    const exists = selectedPresets.includes(option);
    const nextPresets = exists
      ? selectedPresets.filter((item) => item !== option)
      : [...selectedPresets, option];
    applyScholarshipChecklist(nextPresets, hasOtherScholarshipOption, otherScholarshipText);
  };

  const handleToggleOtherOption = () => {
    const nextHasOther = !hasOtherScholarshipOption;
    applyScholarshipChecklist(
      selectedPresets,
      nextHasOther,
      nextHasOther ? otherScholarshipText : ''
    );
  };

  const handleOtherTextChange = (val: string) => {
    applyScholarshipChecklist(selectedPresets, hasOtherScholarshipOption, val);
  };

  const handlePdpaConsent = async (consented: boolean) => {
    try {
      const updated = await api.savePdpaDecision(consented);
      const merged = { ...form, ...updated.basicInfo };
      isDirtyRef.current = false;
      setFormState(merged);
      onDraftChange?.(null);
      onUpdated(merged);
      showSaveSuccess(
        consented
          ? 'บันทึกความยินยอม PDPA เรียบร้อยแล้ว สามารถกรอกข้อมูลพื้นฐานได้ทันที'
          : 'บันทึกผลการพิจารณา PDPA เรียบร้อยแล้ว',
        'บันทึกข้อมูลเสร็จสิ้นแล้ว'
      );
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    }
  };

  const renderSelfDeleteSection = () =>
    onDeleteAccount ? (
      <section className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 surface-card">
        <div className="space-y-0.5">
          <h3 className="font-display text-sm font-bold text-rose-700 dark:text-rose-300">
            การลบบัญชีผู้ใช้และข้อมูลส่วนบุคคล (PDPA)
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            หากต้องการยกเลิกการใช้งาน สามารถลบบัญชีและข้อมูลทั้งหมดออกจากระบบได้ถาวร
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>ลบบัญชีผู้ใช้ของฉัน</span>
        </button>
      </section>
    ) : null;

  const renderSelfDeleteModal = () => (
    <AnimatePresence>
      {showDeleteConfirm && onDeleteAccount && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="ยืนยันการลบบัญชีผู้ใช้ของฉัน"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.15, ease: 'easeOut' }}
          style={{ willChange: 'opacity' }}
          onClick={(e) => {
            if (!deletingAccount && e.target === e.currentTarget) setShowDeleteConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-4"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.17,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ willChange: 'transform, opacity' }}
            className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-[#111827] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-rose-700 dark:text-rose-300">
                  ยืนยันการลบบัญชีผู้ใช้
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                  ข้อมูลพื้นฐาน เอกสารส่วนตัว ใบสมัครทุน ผลการเรียน และชั่วโมงจิตอาสาของคุณจะถูกลบออกจากระบบถาวร และไม่สามารถกู้คืนได้
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-sm text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F8FC] dark:hover:bg-[#334155]"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={async () => {
                  setDeletingAccount(true);
                  try {
                    await onDeleteAccount();
                  } catch (err) {
                    setFeedback({ type: 'error', text: (err as Error).message });
                    setShowDeleteConfirm(false);
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{deletingAccount ? 'กำลังลบบัญชี...' : 'ยืนยันลบบัญชี'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!form.pdpaConsented) {
    return (
      <div className="space-y-6">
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
        <PdpaConsentModal
          declined={Boolean(form.pdpaDeclined)}
          onConsent={() => handlePdpaConsent(true)}
          onDecline={() => handlePdpaConsent(false)}
        />
        {renderSelfDeleteSection()}
        {renderSelfDeleteModal()}
      </div>
    );
  }

  const handleSave = async (asDraft: boolean) => {
    setFeedback(null);
    const cleanedScholarships = buildReceivedScholarshipsFromChecklist(
      selectedPresets,
      hasOtherScholarshipOption,
      otherScholarshipText
    );
    const hasAnySelected = selectedPresets.length > 0 || hasOtherScholarshipOption;

    if (!asDraft) {
      if (!form.studentId.trim() || !form.fullName.trim() || !form.phone.trim()) {
        setFeedback({
          type: 'error',
          text: 'กรุณากรอกรหัสนักศึกษา ชื่อ-นามสกุล และเบอร์โทรศัพท์ให้ครบถ้วนก่อนบันทึก',
        });
        return;
      }
      if (!form.gpax.trim() || !form.gpaTerm1.trim() || !form.gpaTerm2.trim()) {
        setFeedback({
          type: 'error',
          text: 'กรุณากรอกข้อมูลเกรดเฉลี่ย (GPAX, ภาคเรียนที่ 1, ภาคเรียนที่ 2) ในหน้าต่างเกรดเฉลี่ย',
        });
        setShowGpaModal(true);
        return;
      }
      if (hasOtherScholarshipOption && !otherScholarshipText.trim()) {
        setFeedback({
          type: 'error',
          text: 'กรุณาพิมพ์ระบุชื่อทุนการศึกษาในช่อง "อื่นๆ โปรดระบุ"',
        });
        return;
      }
    }

    setSaving(true);
    try {
      const summaryText = cleanedScholarships.map((s) => s.name).join(', ');
      const payload: BasicInfoData = {
        ...form,
        hasOtherScholarship:
          cleanedScholarships.length > 0 || hasAnySelected ? 'ได้รับทุน' : 'ไม่ได้รับทุน',
        receivedScholarships: cleanedScholarships,
        otherScholarshipDetail: summaryText,
        isDraft: asDraft,
      };
      const res = await api.saveBasicInfo(payload);
      isDirtyRef.current = false;
      setFormState(res.basicInfo);
      const nextState = extractScholarshipChecklistState(
        res.basicInfo.hasOtherScholarship === 'ได้รับทุน'
          ? res.basicInfo.receivedScholarships
          : [],
        res.basicInfo.hasOtherScholarship === 'ได้รับทุน'
          ? res.basicInfo.otherScholarshipDetail
          : ''
      );
      setSelectedPresets(nextState.selectedPresets);
      setHasOtherScholarshipOption(nextState.hasOther);
      setOtherScholarshipText(nextState.otherText);

      onDraftChange?.(null);
      onUpdated(res.basicInfo);
      if (!asDraft) {
        setIsEditing(false);
      }
      const successMessage = asDraft
        ? 'บันทึกฉบับร่างข้อมูลพื้นฐานเรียบร้อยแล้ว'
        : 'บันทึกข้อมูลพื้นฐานเรียบร้อยแล้ว สามารถไปอัปโหลดเอกสารส่วนตัวหรือกรอกใบสมัครทุนได้ทันที';
      setFeedback({
        type: 'success',
        text: successMessage,
      });
      showSaveSuccess(
        successMessage,
        asDraft ? 'บันทึกฉบับร่างเสร็จสิ้นแล้ว' : 'บันทึกข้อมูลเสร็จสิ้นแล้ว'
      );
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const totalSelectedScholarships =
    selectedPresets.length + (hasOtherScholarshipOption ? 1 : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 surface-card">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            ส่วนที่ 1 ข้อมูลพื้นฐานนักศึกษา
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            ยินยอม PDPA เมื่อ{' '}
            {form.pdpaConsentedAt
              ? new Date(form.pdpaConsentedAt).toLocaleDateString('th-TH')
              : 'เรียบร้อยแล้ว'}{' '}
            · สามารถกดดึงข้อมูลนี้ไปเติมในใบสมัครทุนได้อัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#BFDBFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E293B] px-4 py-2 text-sm font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors"
            >
              <Edit3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>แก้ไขข้อมูลพื้นฐาน</span>
            </button>
          )}
          {onGoToDocuments && (
            <button
              type="button"
              onClick={onGoToDocuments}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-4 py-2 text-sm font-medium text-[#1E3A8A] dark:text-[#E2E8F0] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
            >
              <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>ไปส่วนที่ 2: เอกสารส่วนตัว</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToApplication}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ไปหน้าสมัครทุน</span>
          </button>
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

      {/* Summary View after Saving */}
      {!isEditing && (
        <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 lg:p-8 space-y-6 surface-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-5">
            <div className="flex items-center gap-4">
              {form.profilePhoto ? (
                <DriveImage
                  src={form.profilePhoto.url}
                  driveFileId={form.profilePhoto.driveFileId}
                  alt="รูปติดบัตรนักศึกษา 1.5 นิ้ว"
                  className="h-24 w-20 rounded-xl border border-[#DCE6F2] dark:border-[#334155] object-cover"
                />
              ) : (
                <div className="flex h-24 w-20 items-center justify-center rounded-xl border border-dashed border-[#DCE6F2] dark:border-[#334155] bg-[#F4F8FC] dark:bg-[#0F172A] text-xs text-[#64748B] dark:text-[#94A3B8]">
                  ไม่มีรูป 1.5&quot;
                </div>
              )}
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>บันทึกข้อมูลพื้นฐานแล้ว</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  {form.fullName || '-'}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  รหัสนักศึกษา {form.studentId || '-'} · {form.yearLevel} · ปีการศึกษา {form.academicYear}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 rounded-xl bg-[#F4F8FC] dark:bg-[#0F172A] px-5 py-3 border border-[#DCE6F2] dark:border-[#1E293B] text-center">
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">GPAX</p>
                <p className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                  {form.gpax || '-'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">ภาคเรียนที่ 1</p>
                <p className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {form.gpaTerm1 || '-'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">ภาคเรียนที่ 2</p>
                <p className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {form.gpaTerm2 || '-'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#1E293B] dark:text-[#CBD5E1]">
            <div className="space-y-2">
              <h4 className="font-display font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                ข้อมูลส่วนตัวและการติดต่อ
              </h4>
              <p>
                เบอร์โทรศัพท์: <span className="tabular-nums">{form.phone || '-'}</span>
              </p>
              <p>อีเมล: {form.email || '-'}</p>
              <p>Facebook: {form.facebook || '-'}</p>
              <p>
                วันเกิด: {form.birthDate || '-'} (อายุ {form.age || '-'} ปี)
              </p>
              <p>
                สัญชาติ/เชื้อชาติ/ศาสนา: {form.nationality} / {form.ethnicity} / {form.religion}
              </p>
              <p>ที่อยู่ตามทะเบียนบ้าน: {form.registeredAddress || '-'}</p>
              <p>ที่อยู่ปัจจุบัน: {form.currentAddress || '-'}</p>
              <p>
                ค่าใช้จ่ายที่ได้รับต่อเดือน:{' '}
                <span className="tabular-nums">{form.monthlyAllowance || '-'} บาท</span>
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-display font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                ทุนการศึกษา สุขภาพ และครอบครัว
              </h4>
              <p>
                โรคประจำตัว: {form.hasChronicDisease}{' '}
                {form.hasChronicDisease === 'มี' ? `(${form.chronicDiseaseDetail})` : ''}
              </p>
              <p>
                กยศ.: {form.hasStudentLoan}{' '}
                {form.hasStudentLoan === 'กู้' ? `(ปีการศึกษา ${form.studentLoanYear})` : ''}
              </p>
              <div>
                <p>
                  ทุนการศึกษาที่ได้รับ:{' '}
                  <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {form.hasOtherScholarship}
                  </span>
                </p>
                {form.hasOtherScholarship === 'ได้รับทุน' && (
                  <ul className="mt-1.5 space-y-1 pl-4 list-disc text-xs text-[#334155] dark:text-[#CBD5E1]">
                    {sanitizeReceivedScholarships(
                      form.receivedScholarships,
                      form.otherScholarshipDetail
                    ).length > 0 ? (
                      sanitizeReceivedScholarships(
                        form.receivedScholarships,
                        form.otherScholarshipDetail
                      ).map((item) => (
                        <li key={item.id}>
                          <span className="font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                            {item.name}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li>{formatReceivedScholarshipsText(form) || '-'}</li>
                    )}
                  </ul>
                )}
              </div>
              <p>
                งานพิเศษ: {form.hasPartTimeJob}{' '}
                {form.hasPartTimeJob === 'ทำ' ? `(${form.partTimeJobDetail})` : ''}
              </p>
              <p>
                บิดา: {form.father.fullName || '-'} · {form.father.occupation || '-'} (
                {form.father.monthlyIncome || '0'} บ./ด.)
              </p>
              <p>
                มารดา: {form.mother.fullName || '-'} · {form.mother.occupation || '-'} (
                {form.mother.monthlyIncome || '0'} บ./ด.)
              </p>
              <p>
                สถานภาพครอบครัว: {form.parentsMaritalStatus} · พักอาศัยอยู่กับ:{' '}
                {form.livingWith === 'อื่นๆ' ? form.livingWithOther : form.livingWith}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Full Edit Form */}
      {isEditing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave(false);
          }}
          className="space-y-6"
        >
          {/* Photo Upload */}
          <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-4 surface-card">
            <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
              รูปถ่ายประจำตัวนักศึกษา (1.5 นิ้ว)
            </h3>
            <FileUploadField
              label="อัปโหลดรูปตัวเอง 1.5 นิ้ว"
              helperText="*หมายเหตุ* ต้องเป็นรูปติดบัตรเท่านั้น รองรับไฟล์ JPG, PNG และ WEBP ขนาดไม่เกิน 3 MB"
              files={form.profilePhoto ? [form.profilePhoto] : []}
              onChange={(files) => {
                const next = { ...form, profilePhoto: files[0] || null };
                setForm(next);
                void api
                  .saveBasicInfo(next)
                  .then((res) => onUpdated(res.basicInfo))
                  .catch(() => {});
              }}
              maxSizeMB={3}
              allowPdf={false}
              multiple={false}
              studentId={form.studentId || basicInfo.studentId}
            />
          </section>

          {/* Part 1: Education Info */}
          <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
              <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                1. ข้อมูลการศึกษา
              </h3>
              <button
                type="button"
                onClick={() => setShowGpaModal(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#BFDBFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E293B] px-4 py-2 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors"
              >
                <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>เปิดหน้าต่างกรอกเกรดเฉลี่ย (GPAX / ภาคเรียน) *</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="bi-year"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  ปีการศึกษา (พ.ศ.) *
                </label>
                <select
                  id="bi-year"
                  value={form.academicYear}
                  onChange={(e) =>
                    setForm({ ...form, academicYear: e.target.value as BasicInfoData['academicYear'] })
                  }
                  className={INPUT_CLASS}
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="bi-level"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  ชั้นปี *
                </label>
                <select
                  id="bi-level"
                  value={form.yearLevel}
                  onChange={(e) =>
                    setForm({ ...form, yearLevel: e.target.value as BasicInfoData['yearLevel'] })
                  }
                  className={INPUT_CLASS}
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
                  htmlFor="bi-stuid"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  รหัสนักศึกษา *
                </label>
                <input
                  id="bi-stuid"
                  type="text"
                  required
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label
                  htmlFor="bi-name"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  ชื่อ-นามสกุล *
                </label>
                <input
                  id="bi-name"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="bi-cohort"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  รุ่น/รหัสเข้าศึกษา
                </label>
                <input
                  id="bi-cohort"
                  type="text"
                  value={form.cohort}
                  onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                  placeholder="เช่น 67"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="bi-phone"
                  className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]"
                >
                  เบอร์โทรศัพท์ *
                </label>
                <input
                  id="bi-phone"
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-between gap-4 rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC] dark:bg-[#0F172A] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                <div className="flex flex-wrap gap-6 tabular-nums">
                  <span>
                    GPAX: <strong>{form.gpax || 'ยังไม่กรอก'}</strong>
                  </span>
                  <span>
                    ภาคเรียนที่ 1: <strong>{form.gpaTerm1 || 'ยังไม่กรอก'}</strong>
                  </span>
                  <span>
                    ภาคเรียนที่ 2: <strong>{form.gpaTerm2 || 'ยังไม่กรอก'}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGpaModal(true)}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                >
                  แก้ไขเกรด
                </button>
              </div>
            </div>
          </section>

          {/* Part 2: Personal Info & 11-item Scholarship Checklist */}
          <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
            <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD] border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
              2. ข้อมูลส่วนตัวและทุนการศึกษาที่ได้รับ
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  วันเดือนปีเกิด *
                </label>
                <input
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  อายุ *
                </label>
                <input
                  type="text"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  สัญชาติ *
                </label>
                <input
                  type="text"
                  value={form.nationality}
                  onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  เชื้อชาติ *
                </label>
                <input
                  type="text"
                  value={form.ethnicity}
                  onChange={(e) => setForm({ ...form, ethnicity: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  ศาสนา *
                </label>
                <input
                  type="text"
                  value={form.religion}
                  onChange={(e) => setForm({ ...form, religion: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  Email *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  Facebook *
                </label>
                <input
                  type="text"
                  value={form.facebook}
                  onChange={(e) => setForm({ ...form, facebook: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  จำนวนเงินที่ได้รับต่อเดือน (บาท)
                </label>
                <input
                  type="text"
                  value={form.monthlyAllowance}
                  onChange={(e) => setForm({ ...form, monthlyAllowance: e.target.value })}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  ที่อยู่ตามทะเบียนบ้าน *
                </label>
                <textarea
                  rows={2}
                  value={form.registeredAddress}
                  onChange={(e) => setForm({ ...form, registeredAddress: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  ที่อยู่ปัจจุบัน *
                </label>
                <textarea
                  rows={2}
                  value={form.currentAddress}
                  onChange={(e) => setForm({ ...form, currentAddress: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Conditional fields + 11-item Scholarship Checkbox Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E2ECF7] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]">
              <div className="space-y-2">
                <span className="block text-xs font-semibold">มีโรคประจำตัวหรือไม่</span>
                <div className="flex gap-4 text-sm">
                  {(['ไม่มี', 'มี'] as const).map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={form.hasChronicDisease === opt}
                        onChange={() => setForm({ ...form, hasChronicDisease: opt })}
                        className="accent-[#2563EB]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {form.hasChronicDisease === 'มี' && (
                  <input
                    type="text"
                    value={form.chronicDiseaseDetail}
                    onChange={(e) => setForm({ ...form, chronicDiseaseDetail: e.target.value })}
                    placeholder="ระบุรายละเอียดโรคประจำตัว"
                    className={INPUT_CLASS}
                  />
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold">กู้ยืมเงิน กยศ. หรือไม่</span>
                <div className="flex gap-4 text-sm">
                  {(['กู้', 'ไม่กู้'] as const).map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={form.hasStudentLoan === opt}
                        onChange={() => setForm({ ...form, hasStudentLoan: opt })}
                        className="accent-[#2563EB]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {form.hasStudentLoan === 'กู้' && (
                  <input
                    type="text"
                    value={form.studentLoanYear}
                    onChange={(e) => setForm({ ...form, studentLoanYear: e.target.value })}
                    placeholder="ระบุปีการศึกษาที่กู้ เช่น 2569"
                    className={INPUT_CLASS}
                  />
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold">ทำงานพิเศษหรือไม่</span>
                <div className="flex gap-4 text-sm">
                  {(['ทำ', 'ไม่ทำ'] as const).map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={form.hasPartTimeJob === opt}
                        onChange={() => setForm({ ...form, hasPartTimeJob: opt })}
                        className="accent-[#2563EB]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {form.hasPartTimeJob === 'ทำ' && (
                  <input
                    type="text"
                    value={form.partTimeJobDetail}
                    onChange={(e) => setForm({ ...form, partTimeJobDetail: e.target.value })}
                    placeholder="ระบุรายละเอียดงานพิเศษ"
                    className={INPUT_CLASS}
                  />
                )}
              </div>

              {/* 11-item Scholarship Checkbox Grid */}
              <div className="md:col-span-2 space-y-3 rounded-xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#F4F8FC]/90 dark:bg-[#0F172A]/80 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="block text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                      ทุนการศึกษาที่ได้รับ (คลิกเลือกได้มากกว่า 1 ทุน · หากไม่ได้รับไม่ต้องเลือก)
                    </span>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      ข้อมูลที่เลือกจะถูกนำไปสรุปยอดผู้ได้รับทุนแต่ละประเภทบนหน้า Dashboard อัตโนมัติ
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#BFDBFE] bg-white dark:border-[#1E40AF] dark:bg-[#1E293B] px-3 py-1 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                    {totalSelectedScholarships > 0
                      ? `เลือกแล้ว ${totalSelectedScholarships} รายการ`
                      : 'ไม่ได้รับทุน'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {SCHOLARSHIP_PRESET_OPTIONS.map((option, idx) => {
                    const checked = selectedPresets.includes(option);
                    return (
                      <label
                        key={option}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#38BDF8] dark:bg-[#1E293B]'
                            : 'border-[#DCE6F2] bg-white hover:border-[#93C5FD] dark:border-[#334155] dark:bg-[#111827] dark:hover:border-[#475569]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleTogglePreset(option)}
                          className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB] shrink-0"
                        />
                        <span className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                          ({idx + 1}) {option}
                        </span>
                      </label>
                    );
                  })}

                  {/* 11th Option: อื่นๆ โปรดระบุ */}
                  <div
                    className={`sm:col-span-2 rounded-xl border p-3 transition-colors ${
                      hasOtherScholarshipOption
                        ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#38BDF8] dark:bg-[#1E293B]'
                        : 'border-[#DCE6F2] bg-white dark:border-[#334155] dark:bg-[#111827]'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasOtherScholarshipOption}
                        onChange={handleToggleOtherOption}
                        className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB] shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        (11) อื่นๆ โปรดระบุ
                      </span>
                    </label>
                    {hasOtherScholarshipOption && (
                      <div className="mt-2.5 pl-6">
                        <input
                          type="text"
                          value={otherScholarshipText}
                          onChange={(e) => handleOtherTextChange(e.target.value)}
                          placeholder="พิมพ์ชื่อทุนการศึกษาที่ได้รับเพิ่มเติม เช่น ทุนชมรมศิษย์เก่า (คั่นหลายทุนด้วยเครื่องหมาย ,)"
                          aria-label="ระบุชื่อทุนการศึกษาอื่นๆ"
                          className={CARD_INPUT_CLASS}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Part 3: Family */}
          <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
            <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD] border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
              3. ข้อมูลบิดา มารดา ผู้ปกครอง และที่อยู่อาศัย
            </h3>

            <ParentFieldsGroup
              title="3.1 ข้อมูลบิดา"
              value={form.father}
              onChange={(father) => setForm({ ...form, father })}
            />

            <ParentFieldsGroup
              title="3.2 ข้อมูลมารดา"
              value={form.mother}
              onChange={(mother) => setForm({ ...form, mother })}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/60 dark:bg-[#0F172A]/60 p-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  3.3 สถานภาพสมรสของบิดามารดา
                </label>
                <select
                  value={form.parentsMaritalStatus}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      parentsMaritalStatus: e.target.value as BasicInfoData['parentsMaritalStatus'],
                    })
                  }
                  className={CARD_INPUT_CLASS}
                >
                  <option value="อยู่ด้วยกัน">อยู่ด้วยกัน</option>
                  <option value="แยกกันอยู่">แยกกันอยู่</option>
                  <option value="หย่าร้าง">หย่าร้าง</option>
                  <option value="บิดาเสียชีวิต">บิดาเสียชีวิต</option>
                  <option value="มารดาเสียชีวิต">มารดาเสียชีวิต</option>
                  <option value="อื่นๆ">อื่นๆ (โปรดระบุ...)</option>
                </select>
                {form.parentsMaritalStatus === 'อื่นๆ' && (
                  <input
                    type="text"
                    value={form.parentsMaritalStatusOther}
                    onChange={(e) =>
                      setForm({ ...form, parentsMaritalStatusOther: e.target.value })
                    }
                    placeholder="โปรดระบุสถานภาพสมรส"
                    className={`mt-2 ${CARD_INPUT_CLASS}`}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  3.5 ลักษณะที่อยู่อาศัย (พักอาศัยอยู่กับใคร)
                </label>
                <select
                  value={form.livingWith}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      livingWith: e.target.value as BasicInfoData['livingWith'],
                    })
                  }
                  className={CARD_INPUT_CLASS}
                >
                  <option value="อยู่ร่วมกับบิดาและมารดา">อยู่ร่วมกับบิดาและมารดา</option>
                  <option value="พ่อ">พ่อ</option>
                  <option value="แม่">แม่</option>
                  <option value="ปู่ ย่า ตา ยาย">ปู่ ย่า ตา ยาย</option>
                  <option value="อื่นๆ">อื่นๆ (โปรดระบุ)</option>
                </select>
                {form.livingWith === 'อื่นๆ' && (
                  <input
                    type="text"
                    value={form.livingWithOther}
                    onChange={(e) => setForm({ ...form, livingWithOther: e.target.value })}
                    placeholder="โปรดระบุผู้ที่พักอาศัยอยู่ด้วย"
                    className={`mt-2 ${CARD_INPUT_CLASS}`}
                  />
                )}
              </div>
            </div>

            <ParentFieldsGroup
              title="3.4 ข้อมูลผู้ปกครองและครอบครัว (กรณีไม่ใช่บิดาหรือมารดา)"
              value={form.guardian}
              onChange={(guardian) =>
                setForm({
                  ...form,
                  guardian: { ...guardian, relationship: form.guardian.relationship },
                })
              }
              required={false}
              showRelationship
              relationshipValue={form.guardian.relationship}
              onRelationshipChange={(relationship) =>
                setForm({
                  ...form,
                  guardian: { ...form.guardian, relationship },
                })
              }
            />

            <div className="max-w-xs space-y-1">
              <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                จำนวนสมาชิกในครอบครัว (ไม่รวมนักศึกษา)
              </label>
              <input
                type="text"
                value={form.familyMemberCount}
                onChange={(e) => setForm({ ...form, familyMemberCount: e.target.value })}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-5 py-2.5 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
            >
              บันทึกฉบับร่าง
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลพื้นฐาน'}
            </button>
          </div>
        </form>
      )}

      {/* Separate Sub-Window Modal for GPA Entry */}
      <AnimatePresence>
        {showGpaModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gpa-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.15, ease: 'easeOut' }}
            style={{ willChange: 'opacity' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGpaModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.17,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{ willChange: 'transform, opacity' }}
              className="w-full max-w-md rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
                <h3
                  id="gpa-modal-title"
                  className="font-display text-lg font-bold text-[#1E3A8A] dark:text-[#93C5FD]"
                >
                  หน้าต่างบันทึกเกรดเฉลี่ย
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGpaModal(false)}
                  aria-label="ปิดหน้าต่างเกรดเฉลี่ย"
                  className="rounded-lg p-1 text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label
                    htmlFor="gpa-gpax"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    เกรดเฉลี่ยสะสม (GPAX) *
                  </label>
                  <input
                    id="gpa-gpax"
                    type="text"
                    value={form.gpax}
                    onChange={(e) => setForm({ ...form, gpax: e.target.value })}
                    placeholder="เช่น 3.55"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="gpa-t1"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    เกรดเฉลี่ยภาคเรียนที่ 1 ที่ผ่านมา *
                  </label>
                  <input
                    id="gpa-t1"
                    type="text"
                    value={form.gpaTerm1}
                    onChange={(e) => setForm({ ...form, gpaTerm1: e.target.value })}
                    placeholder="เช่น 3.50"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="gpa-t2"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    เกรดเฉลี่ยภาคเรียนที่ 2 ที่ผ่านมา *
                  </label>
                  <input
                    id="gpa-t2"
                    type="text"
                    value={form.gpaTerm2}
                    onChange={(e) => setForm({ ...form, gpaTerm2: e.target.value })}
                    placeholder="เช่น 3.60"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGpaModal(false)}
                  className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
                >
                  ตกลงและบันทึกค่าเกรด
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PDPA Self-Service Account Deletion */}
      {renderSelfDeleteSection()}
      {renderSelfDeleteModal()}
    </div>
  );
}
