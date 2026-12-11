import { useEffect, useRef, useState, type SetStateAction } from 'react';
import { RefreshCw, Send, Save } from 'lucide-react';
import { api } from '../services/api';
import type {
  BasicInfoData,
  ScholarshipApplicationData,
  StructuredAddress,
} from '../types/scholarship';
import {
  ACADEMIC_YEARS,
  YEAR_LEVELS,
  getApplicationStatusMeta,
  prefillApplicationFromBasicInfo,
} from '../utils/scholarshipLogic';
import { FileUploadField } from './FileUploadField';
import { useSaveSuccess } from '../contexts/SaveSuccessContext';

interface StudentApplicationFormProps {
  studentUserId: string;
  basicInfo: BasicInfoData;
  existingApplication: ScholarshipApplicationData | null;
  draftApplication?: ScholarshipApplicationData | null;
  onDraftChange?: (draft: ScholarshipApplicationData | null) => void;
  onSaved: (next: ScholarshipApplicationData) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F8FBFF] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:bg-white dark:focus:bg-[#0B1120] focus:outline-none transition-colors';

const CARD_INPUT_CLASS =
  'w-full rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none transition-colors';

function AddressBlock({
  title,
  value,
  onChange,
}: {
  title: string;
  value: StructuredAddress;
  onChange: (next: StructuredAddress) => void;
}) {
  return (
    <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/70 dark:bg-[#0F172A]/70 p-4 space-y-3">
      <h4 className="font-display text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">{title}</h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            บ้านเลขที่ / หมู่ที่ **
          </label>
          <input
            type="text"
            value={value.houseNo}
            onChange={(e) => onChange({ ...value, houseNo: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            ตรอก / ซอย / ถนน **
          </label>
          <input
            type="text"
            value={value.alleyRoad}
            onChange={(e) => onChange({ ...value, alleyRoad: e.target.value })}
            placeholder="- หากไม่มี"
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            ตำบล / แขวง **
          </label>
          <input
            type="text"
            value={value.subDistrict}
            onChange={(e) => onChange({ ...value, subDistrict: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            อำเภอ / เขต **
          </label>
          <input
            type="text"
            value={value.district}
            onChange={(e) => onChange({ ...value, district: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            จังหวัด **
          </label>
          <input
            type="text"
            value={value.province}
            onChange={(e) => onChange({ ...value, province: e.target.value })}
            className={CARD_INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
            รหัสไปรษณีย์ **
          </label>
          <input
            type="text"
            value={value.postalCode}
            onChange={(e) => onChange({ ...value, postalCode: e.target.value })}
            className={`${CARD_INPUT_CLASS} tabular-nums`}
          />
        </div>
      </div>
    </div>
  );
}

export function StudentApplicationForm({
  studentUserId,
  basicInfo,
  existingApplication,
  draftApplication,
  onDraftChange,
  onSaved,
}: StudentApplicationFormProps) {
  const [form, setFormState] = useState<ScholarshipApplicationData>(() =>
    draftApplication ||
    prefillApplicationFromBasicInfo(basicInfo, existingApplication, studentUserId)
  );
  const isDirtyRef = useRef(Boolean(draftApplication));
  const setForm = (updater: SetStateAction<ScholarshipApplicationData>) => {
    isDirtyRef.current = true;
    setFormState(updater);
  };
  useEffect(() => {
    if (isDirtyRef.current) {
      onDraftChange?.(form);
    }
  }, [form]);

  const { showSaveSuccess } = useSaveSuccess();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const statusMeta = getApplicationStatusMeta(form.status);

  const handleSyncFromBasicInfo = () => {
    setForm((prev) => prefillApplicationFromBasicInfo(basicInfo, prev, studentUserId));
    setFeedback({
      type: 'success',
      text: 'ดึงข้อมูลจากส่วนที่ 1 มาเติมอัตโนมัติเรียบร้อยแล้ว',
    });
  };

  const handleSave = async (submitNow: boolean) => {
    setFeedback(null);
    if (submitNow) {
      if (
        !form.fullName.trim() ||
        !form.studentId.trim() ||
        !form.financialProblemDetail.trim() ||
        !form.scholarshipNecessityDetail.trim() ||
        !form.expectedBenefitDetail.trim()
      ) {
        setFeedback({
          type: 'error',
          text: 'กรุณากรอกข้อมูลสำคัญและคำอธิบายความจำเป็นในส่วนที่ 3.1–3.3 ให้ครบถ้วนก่อนยื่นทุนการศึกษา',
        });
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.saveApplication(form, submitNow);
      isDirtyRef.current = false;
      setFormState(res.application);
      onDraftChange?.(null);
      onSaved(res.application);
      const successMessage = submitNow
        ? 'บันทึกและยื่นสมัครทุนการศึกษาเรียบร้อยแล้ว ข้อมูลถูกส่งไปยังอาจารย์และผู้ดูแลระบบ'
        : 'บันทึกฉบับร่างใบสมัครทุนการศึกษาเรียบร้อยแล้ว';
      setFeedback({
        type: 'success',
        text: successMessage,
      });
      showSaveSuccess(
        successMessage,
        submitNow ? 'ส่งใบสมัครทุนการศึกษาเสร็จสิ้นแล้ว' : 'บันทึกฉบับร่างเสร็จสิ้นแล้ว'
      );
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
            ส่วนที่ 3 กรอกใบสมัครทุนสาขาสังคมศึกษา
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            สถานะปัจจุบัน:{' '}
            <strong className="text-[#1E3A8A] dark:text-[#60A5FA]">{statusMeta.label}</strong> ·
            กรณีไม่มีข้อมูลให้ใส่เครื่องหมาย -
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncFromBasicInfo}
          className="inline-flex items-center gap-2 rounded-xl border border-[#BFDBFE] dark:border-[#1E40AF] bg-[#EFF6FF] dark:bg-[#1E293B] px-4 py-2 text-xs sm:text-sm font-semibold text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors"
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ดึงข้อมูลจากส่วนที่ 1 มาเติมอัตโนมัติ</span>
        </button>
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

      {/* Subsection 3.1: ข้อมูลส่วนตัวผู้สมัคร */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
        <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD] border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          (3.1) ข้อมูลส่วนตัวผู้สมัคร
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ปีการศึกษาที่ขอรับทุน
            </label>
            <select
              value={form.academicYear}
              onChange={(e) =>
                setForm({
                  ...form,
                  academicYear: e.target.value as ScholarshipApplicationData['academicYear'],
                })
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

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ชั้นปี
            </label>
            <select
              value={form.yearLevel}
              onChange={(e) =>
                setForm({
                  ...form,
                  yearLevel: e.target.value as ScholarshipApplicationData['yearLevel'],
                })
              }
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
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              รหัสประจำตัวนักศึกษา **
            </label>
            <input
              type="text"
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ชื่อ – นามสกุล **
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ชั้นปี / หมู่เรียน **
            </label>
            <input
              type="text"
              value={form.yearAndSection}
              onChange={(e) => setForm({ ...form, yearAndSection: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ผลการเรียนเฉลี่ยสะสม (GPAX) **
            </label>
            <input
              type="text"
              value={form.gpax}
              onChange={(e) => setForm({ ...form, gpax: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              วัน / เดือน / ปีเกิด **
            </label>
            <input
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              อายุ **
            </label>
            <input
              type="text"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              สัญชาติ **
            </label>
            <input
              type="text"
              value={form.nationality}
              onChange={(e) => setForm({ ...form, nationality: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              เชื้อชาติ **
            </label>
            <input
              type="text"
              value={form.ethnicity}
              onChange={(e) => setForm({ ...form, ethnicity: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ศาสนา **
            </label>
            <input
              type="text"
              value={form.religion}
              onChange={(e) => setForm({ ...form, religion: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              เบอร์โทรศัพท์ติดต่อ **
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              Facebook **
            </label>
            <input
              type="text"
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <AddressBlock
          title="ที่อยู่ตามทะเบียนบ้าน"
          value={form.registeredAddress}
          onChange={(registeredAddress) => setForm({ ...form, registeredAddress })}
        />

        <AddressBlock
          title="ที่อยู่ปัจจุบัน"
          value={form.currentAddress}
          onChange={(currentAddress) => setForm({ ...form, currentAddress })}
        />

        {/* Financial sponsor & Health & Income */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2ECF7] dark:border-[#1E293B]">
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ข้าพเจ้าได้รับการอุปการะด้านการเงินจาก **
            </label>
            <input
              type="text"
              value={form.financialSponsorName}
              onChange={(e) => setForm({ ...form, financialSponsorName: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              มีความสัมพันธ์โดยเป็น
            </label>
            <select
              value={form.financialSponsorRelation}
              onChange={(e) =>
                setForm({
                  ...form,
                  financialSponsorRelation:
                    e.target.value as ScholarshipApplicationData['financialSponsorRelation'],
                })
              }
              className={INPUT_CLASS}
            >
              <option value="บิดา">บิดา</option>
              <option value="มารดา">มารดา</option>
              <option value="ปู่ ย่า ตา ยาย">ปู่ ย่า ตา ยาย</option>
              <option value="อื่นๆ">อื่น ๆ (โปรดระบุ)</option>
            </select>
            {form.financialSponsorRelation === 'อื่นๆ' && (
              <input
                type="text"
                value={form.financialSponsorRelationOther}
                onChange={(e) =>
                  setForm({ ...form, financialSponsorRelationOther: e.target.value })
                }
                placeholder="โปรดระบุความสัมพันธ์"
                className={`mt-2 ${INPUT_CLASS}`}
              />
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ค่าใช้จ่ายที่ได้รับต่อเดือน (บาท)
            </label>
            <input
              type="text"
              value={form.monthlyExpenses}
              onChange={(e) => setForm({ ...form, monthlyExpenses: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2ECF7] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold">โรคประจำตัว</span>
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
                placeholder="โปรดระบุโรคประจำตัว"
                className={INPUT_CLASS}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold">การกู้ยืมเงิน กยศ.</span>
            <div className="flex gap-4 text-sm">
              {(['กู้ กยศ.', 'ไม่กู้ กยศ.'] as const).map((opt) => (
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
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold">การได้รับทุนการศึกษาอื่น</span>
            <div className="flex gap-4 text-sm">
              {(['ไม่ได้รับ', 'ได้รับ'] as const).map((opt) => (
                <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={form.hasOtherScholarship === opt}
                    onChange={() => setForm({ ...form, hasOtherScholarship: opt })}
                    className="accent-[#2563EB]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
            {form.hasOtherScholarship === 'ได้รับ' && (
              <input
                type="text"
                value={form.otherScholarshipNameAmount}
                onChange={(e) => setForm({ ...form, otherScholarshipNameAmount: e.target.value })}
                placeholder="ระบุชื่อทุนและจำนวนเงิน"
                className={INPUT_CLASS}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold">การทำงานหารายได้เสริม</span>
            <div className="flex gap-4 text-sm">
              {(['ไม่ได้ทำงาน', 'ทำงาน'] as const).map((opt) => (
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
            {form.hasPartTimeJob === 'ทำงาน' && (
              <input
                type="text"
                value={form.partTimeJobDetailIncome}
                onChange={(e) => setForm({ ...form, partTimeJobDetailIncome: e.target.value })}
                placeholder="ระบุลักษณะงานและรายได้ที่ได้รับ"
                className={INPUT_CLASS}
              />
            )}
          </div>
        </div>
      </section>

      {/* Subsection 3.2: ข้อมูลครอบครัวและผู้ปกครอง */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
        <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD] border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          (3.2) ข้อมูลครอบครัวและผู้ปกครอง
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/70 dark:bg-[#0F172A]/70 p-4 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
              ข้อมูลบิดา
            </h4>
            <input
              type="text"
              placeholder="ชื่อ – นามสกุล"
              value={form.father.fullName}
              onChange={(e) =>
                setForm({ ...form, father: { ...form.father, fullName: e.target.value } })
              }
              className={CARD_INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.father.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    father: {
                      ...form.father,
                      status: e.target.value as 'ยังมีชีวิตอยู่' | 'ถึงแก่กรรม' | '',
                    },
                  })
                }
                className={CARD_INPUT_CLASS}
              >
                <option value="">สถานภาพ</option>
                <option value="ยังมีชีวิตอยู่">ยังมีชีวิตอยู่</option>
                <option value="ถึงแก่กรรม">ถึงแก่กรรม</option>
              </select>
              <input
                type="text"
                placeholder="อายุ"
                value={form.father.age}
                onChange={(e) =>
                  setForm({ ...form, father: { ...form.father, age: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="text"
                placeholder="อาชีพ"
                value={form.father.occupation}
                onChange={(e) =>
                  setForm({ ...form, father: { ...form.father, occupation: e.target.value } })
                }
                className={CARD_INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="สถานที่ทำงาน"
                value={form.father.workplace}
                onChange={(e) =>
                  setForm({ ...form, father: { ...form.father, workplace: e.target.value } })
                }
                className={CARD_INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="รายได้ต่อเดือน"
                value={form.father.monthlyIncome}
                onChange={(e) =>
                  setForm({ ...form, father: { ...form.father, monthlyIncome: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="text"
                placeholder="เบอร์โทรศัพท์"
                value={form.father.phone}
                onChange={(e) =>
                  setForm({ ...form, father: { ...form.father, phone: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE6F2] dark:border-[#1E293B] bg-[#F4F8FC]/70 dark:bg-[#0F172A]/70 p-4 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
              ข้อมูลมารดา
            </h4>
            <input
              type="text"
              placeholder="ชื่อ – นามสกุล"
              value={form.mother.fullName}
              onChange={(e) =>
                setForm({ ...form, mother: { ...form.mother, fullName: e.target.value } })
              }
              className={CARD_INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.mother.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mother: {
                      ...form.mother,
                      status: e.target.value as 'ยังมีชีวิตอยู่' | 'ถึงแก่กรรม' | '',
                    },
                  })
                }
                className={CARD_INPUT_CLASS}
              >
                <option value="">สถานภาพ</option>
                <option value="ยังมีชีวิตอยู่">ยังมีชีวิตอยู่</option>
                <option value="ถึงแก่กรรม">ถึงแก่กรรม</option>
              </select>
              <input
                type="text"
                placeholder="อายุ"
                value={form.mother.age}
                onChange={(e) =>
                  setForm({ ...form, mother: { ...form.mother, age: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="text"
                placeholder="อาชีพ"
                value={form.mother.occupation}
                onChange={(e) =>
                  setForm({ ...form, mother: { ...form.mother, occupation: e.target.value } })
                }
                className={CARD_INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="สถานที่ทำงาน"
                value={form.mother.workplace}
                onChange={(e) =>
                  setForm({ ...form, mother: { ...form.mother, workplace: e.target.value } })
                }
                className={CARD_INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="รายได้ต่อเดือน"
                value={form.mother.monthlyIncome}
                onChange={(e) =>
                  setForm({ ...form, mother: { ...form.mother, monthlyIncome: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
              <input
                type="text"
                placeholder="เบอร์โทรศัพท์"
                value={form.mother.phone}
                onChange={(e) =>
                  setForm({ ...form, mother: { ...form.mother, phone: e.target.value } })
                }
                className={`${CARD_INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              สถานภาพสมรสของบิดาและมารดา
            </label>
            <select
              value={form.parentsMaritalStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  parentsMaritalStatus:
                    e.target.value as ScholarshipApplicationData['parentsMaritalStatus'],
                })
              }
              className={INPUT_CLASS}
            >
              <option value="อยู่ด้วยกัน">อยู่ด้วยกัน</option>
              <option value="แยกกันอยู่ตามอาชีพ">แยกกันอยู่ตามอาชีพ</option>
              <option value="หย่า">หย่า</option>
              <option value="อื่นๆ">อื่น ๆ (โปรดระบุ)</option>
            </select>
            {form.parentsMaritalStatus === 'อื่นๆ' && (
              <input
                type="text"
                value={form.parentsMaritalStatusOther}
                onChange={(e) =>
                  setForm({ ...form, parentsMaritalStatusOther: e.target.value })
                }
                placeholder="โปรดระบุ"
                className={`mt-2 ${INPUT_CLASS}`}
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              จำนวนสมาชิกในครัวเรือน (ไม่รวมผู้สมัคร)
            </label>
            <input
              type="text"
              value={form.householdMembersCount}
              onChange={(e) => setForm({ ...form, householdMembersCount: e.target.value })}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              สถานะการอยู่อาศัย
            </label>
            <select
              value={form.housingStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  housingStatus: e.target.value as ScholarshipApplicationData['housingStatus'],
                })
              }
              className={INPUT_CLASS}
            >
              <option value="บ้านของตนเอง">บ้านของตนเอง</option>
              <option value="บ้านเช่า">บ้านเช่า</option>
              <option value="อื่นๆ">อื่น ๆ (โปรดระบุ)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-1">
              ปัจจุบันนักศึกษาพักอาศัยอยู่กับใคร
            </label>
            <input
              type="text"
              value={form.currentlyLivingWith}
              onChange={(e) => setForm({ ...form, currentlyLivingWith: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Subsection 3.3: ปัญหาและความจำเป็นในการขอรับทุน + แนบเอกสารประกอบ */}
      <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#1E293B] bg-white dark:bg-[#111827] p-6 space-y-5 surface-card">
        <div className="border-b border-[#E2ECF7] dark:border-[#1E293B] pb-3">
          <h3 className="font-display text-base font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
            (3.3) ปัญหาและความจำเป็นในการขอรับทุน + แนบเอกสารประกอบการขอรับทุน
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            อธิบายความจำเป็นทางการเงิน แผนการใช้ทุน และแนบภาพถ่ายบ้านพักอาศัย/ครอบครัว (ขนาดไม่เกิน 3 MB ต่อไฟล์)
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              1. สภาพปัญหาและความจำเป็นทางการเงิน *
            </label>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              อธิบายสภาพความเป็นอยู่ของครอบครัว ภาระค่าใช้จ่าย รายได้ของผู้ปกครอง ภาระหนี้สิน (ถ้ามี) และปัญหาที่ส่งผลต่อการศึกษา
            </p>
            <textarea
              rows={3}
              value={form.financialProblemDetail}
              onChange={(e) => setForm({ ...form, financialProblemDetail: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              2. เหตุผลและความจำเป็นในการขอรับทุนการศึกษา *
            </label>
            <textarea
              rows={3}
              value={form.scholarshipNecessityDetail}
              onChange={(e) => setForm({ ...form, scholarshipNecessityDetail: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
              3. แผนการใช้ทุนและประโยชน์ที่คาดว่าจะได้รับจากทุนการศึกษา *
            </label>
            <textarea
              rows={3}
              value={form.expectedBenefitDetail}
              onChange={(e) => setForm({ ...form, expectedBenefitDetail: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-5 pt-4 border-t border-[#E2ECF7] dark:border-[#1E293B]">
          <FileUploadField
            label="แนบเอกสารประกอบ: ภาพถ่ายภายในบ้านที่พักอาศัย (ขั้นต่ำ 1 รูป)"
            helperText="แสดงสภาพภายในบริเวณบ้านที่พักอาศัย · สูงสุด 3 MB ต่อไฟล์"
            files={form.indoorHousePhotos}
            onChange={(indoorHousePhotos) => {
              const next = { ...form, indoorHousePhotos };
              setForm(next);
              void api
                .saveApplication(next, false)
                .then((res) => onSaved(res.application))
                .catch(() => {});
            }}
            maxSizeMB={3}
            allowPdf={true}
            minCount={1}
            studentId={form.studentId || basicInfo.studentId}
          />

          <FileUploadField
            label="แนบเอกสารประกอบ: ภาพถ่ายผู้สมัครร่วมกับสมาชิกในครอบครัว (ภายในบ้าน ขั้นต่ำ 1 รูป)"
            helperText="ภาพผู้สมัครถ่ายร่วมกับสมาชิกในครอบครัวภายในบ้าน · สูงสุด 3 MB ต่อไฟล์"
            files={form.indoorFamilyPhotos}
            onChange={(indoorFamilyPhotos) => {
              const next = { ...form, indoorFamilyPhotos };
              setForm(next);
              void api
                .saveApplication(next, false)
                .then((res) => onSaved(res.application))
                .catch(() => {});
            }}
            maxSizeMB={3}
            allowPdf={true}
            minCount={1}
            studentId={form.studentId || basicInfo.studentId}
          />

          <FileUploadField
            label="แนบเอกสารประกอบ: ภาพถ่ายบริเวณด้านหน้าที่พักอาศัย (ภายนอกบ้าน ขั้นต่ำ 1 รูป)"
            helperText="แสดงบริเวณด้านหน้าและสภาพแวดล้อมภายนอกบ้าน · สูงสุด 3 MB ต่อไฟล์"
            files={form.outdoorHousePhotos}
            onChange={(outdoorHousePhotos) => {
              const next = { ...form, outdoorHousePhotos };
              setForm(next);
              void api
                .saveApplication(next, false)
                .then((res) => onSaved(res.application))
                .catch(() => {});
            }}
            maxSizeMB={3}
            allowPdf={true}
            minCount={1}
            studentId={form.studentId || basicInfo.studentId}
          />

          <FileUploadField
            label="แนบเอกสารประกอบ: ภาพถ่ายผู้สมัครร่วมกับสมาชิกในครอบครัว (ภายนอกบ้าน ขั้นต่ำ 1 รูป)"
            helperText="ภาพผู้สมัครถ่ายร่วมกับสมาชิกในครอบครัวบริเวณหน้าบ้าน · สูงสุด 3 MB ต่อไฟล์"
            files={form.outdoorFamilyPhotos}
            onChange={(outdoorFamilyPhotos) => {
              const next = { ...form, outdoorFamilyPhotos };
              setForm(next);
              void api
                .saveApplication(next, false)
                .then((res) => onSaved(res.application))
                .catch(() => {});
            }}
            maxSizeMB={3}
            allowPdf={true}
            minCount={1}
            studentId={form.studentId || basicInfo.studentId}
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSave(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#1E293B] px-5 py-2.5 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
        >
          <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>บันทึกฉบับร่าง</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleSave(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] transition-colors"
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{saving ? 'กำลังส่งข้อมูล...' : 'ยื่นทุนการศึกษา'}</span>
        </button>
      </div>
    </div>
  );
}
