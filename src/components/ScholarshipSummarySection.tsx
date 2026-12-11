import { useEffect, useMemo, useState } from 'react';
import { Award, ChevronRight, Search, Users, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ScholarshipCategorySummary } from '../types/scholarship';

interface ScholarshipSummarySectionProps {
  summary: ScholarshipCategorySummary[];
  loading?: boolean;
  onSelectRecipientUser?: (studentUserId: string) => void;
}

export function ScholarshipSummarySection({
  summary,
  loading = false,
  onSelectRecipientUser,
}: ScholarshipSummarySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<ScholarshipCategorySummary | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Keep selectedCategory synchronized when summary refreshes after edits
  useEffect(() => {
    if (!selectedCategory) return;
    const updated = summary.find((s) => s.scholarshipKey === selectedCategory.scholarshipKey);
    setSelectedCategory(updated || null);
  }, [summary, selectedCategory?.scholarshipKey]);

  useEffect(() => {
    if (!selectedCategory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCategory(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCategory]);

  const filteredSummary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return summary;
    return summary.filter(
      (item) =>
        item.scholarshipName.toLowerCase().includes(q) ||
        item.recipients.some(
          (r) =>
            r.fullName.toLowerCase().includes(q) ||
            r.studentId.toLowerCase().includes(q)
        )
    );
  }, [summary, searchQuery]);

  const uniqueRecipientTotal = useMemo(() => {
    const ids = new Set<string>();
    for (const cat of summary) {
      for (const r of cat.recipients) {
        ids.add(r.studentUserId);
      }
    }
    return ids.size;
  }, [summary]);

  return (
    <section
      aria-label="สรุปผู้ได้รับทุนการศึกษาตามประเภททุน"
      className="rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 sm:p-6 space-y-4 surface-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCE6F2] dark:border-[#1E293B] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA]">
            <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              สรุปผู้ได้รับทุนการศึกษาตามประเภททุน
            </h2>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            รวบรวมอัตโนมัติจากข้อมูลทุนที่ได้รับ · คลิกที่การ์ดประเภททุนเพื่อดูรายชื่อผู้ได้รับทุน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#1D4ED8]/60 dark:bg-[#172554] px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {summary.length} ประเภททุน · ผู้ได้รับทุน {uniqueRecipientTotal} คน
            </span>
          </span>

          {summary.length > 3 && (
            <div className="relative">
              <Search
                className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อทุนหรือนักศึกษา..."
                aria-label="ค้นหาชื่อทุนการศึกษาหรือนักศึกษา"
                className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#0F172A] pl-8 pr-3 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <p className="py-6 text-center text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
          กำลังรวบรวมข้อมูลทุนการศึกษา...
        </p>
      ) : summary.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DCE6F2] bg-[#F4F8FC]/70 dark:border-[#334155] dark:bg-[#0F172A] p-6 text-center space-y-1.5">
          <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            ยังไม่มีข้อมูลทุนการศึกษาที่นักศึกษายืนยันแล้ว
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            เมื่อนักศึกษาเลือกทุนการศึกษาที่ได้รับและบันทึกข้อมูล ระบบจะจำแนกประเภททุนและนับจำนวนผู้ได้รับทุนให้อัตโนมัติ
          </p>
        </div>
      ) : filteredSummary.length === 0 ? (
        <p className="py-6 text-center text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
          ไม่พบประเภททุนการศึกษาที่ตรงกับคำค้นหา &quot;{searchQuery}&quot;
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSummary.map((category) => (
            <button
              key={category.scholarshipKey}
              type="button"
              onClick={() => setSelectedCategory(category)}
              aria-label={`ดูรายชื่อผู้ได้รับ ${category.scholarshipName} จำนวน ${category.recipientCount} คน`}
              className="group rounded-xl border border-[#DCE6F2] bg-[#F8FAFC] hover:border-[#2563EB] hover:bg-[#EFF6FF]/70 dark:border-[#1E293B] dark:bg-[#0F172A] dark:hover:border-[#38BDF8] dark:hover:bg-[#172554]/50 p-4 text-left transition-all flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] line-clamp-2">
                  {category.scholarshipName}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  คลิกเพื่อดูรายชื่อผู้รับทุน
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center rounded-lg border border-[#BFDBFE] bg-white dark:border-[#1D4ED8]/60 dark:bg-[#172554] px-2.5 py-1 text-xs font-bold text-[#1E3A8A] dark:text-[#93C5FD] tabular-nums">
                  {category.recipientCount.toLocaleString()} คน
                </span>
                <ChevronRight
                  className="h-4 w-4 text-[#64748B] group-hover:text-[#2563EB] dark:text-[#94A3B8] dark:group-hover:text-[#60A5FA] transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Recipient List Modal */}
      <AnimatePresence>
        {selectedCategory && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scholarship-recipients-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.15, ease: 'easeOut' }}
            style={{ willChange: 'opacity' }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedCategory(null);
              }
            }}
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
              className="w-full max-w-2xl rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#1E293B] dark:bg-[#0F172A] px-6 py-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                    รายชื่อผู้ได้รับทุนการศึกษา
                  </p>
                  <h3
                    id="scholarship-recipients-modal-title"
                    className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] break-words"
                  >
                    {selectedCategory.scholarshipName}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    จำนวนผู้ได้รับทุนทั้งหมด {selectedCategory.recipientCount.toLocaleString()} คน
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  aria-label="ปิดหน้าต่างรายชื่อผู้ได้รับทุน"
                  className="rounded-lg border border-[#CBD5E1] bg-white p-1.5 text-[#475569] hover:bg-[#EFF6FF] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:hover:bg-[#334155]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-y-auto p-6">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE6F2] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <th className="py-2 pr-2 font-semibold w-10">ที่</th>
                      <th className="py-2 pr-3 font-semibold">รหัสนักศึกษา</th>
                      <th className="py-2 pr-3 font-semibold">ชื่อ-นามสกุล</th>
                      <th className="py-2 pr-3 font-semibold">ชั้นปี</th>
                      <th className="py-2 pr-3 font-semibold">ปีการศึกษา</th>
                      {selectedCategory.recipients.some((r) => r.provider) && (
                        <th className="py-2 pr-3 font-semibold">หน่วยงาน / แหล่งทุน</th>
                      )}
                      {onSelectRecipientUser && (
                        <th className="py-2 text-right font-semibold">โปรไฟล์</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F7] dark:divide-[#1E293B]">
                    {selectedCategory.recipients.map((recipient, idx) => (
                      <tr
                        key={recipient.studentUserId}
                        className="hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]/60 transition-colors"
                      >
                        <td className="py-2.5 pr-2 tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {recipient.studentId}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {recipient.fullName}
                        </td>
                        <td className="py-2.5 pr-3 text-[#475569] dark:text-[#CBD5E1]">
                          {recipient.yearLevel}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums text-[#475569] dark:text-[#CBD5E1]">
                          {recipient.academicYear}
                        </td>
                        {selectedCategory.recipients.some((r) => r.provider) && (
                          <td className="py-2.5 pr-3 text-[#475569] dark:text-[#CBD5E1]">
                            {recipient.provider || '-'}
                          </td>
                        )}
                        {onSelectRecipientUser && (
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              aria-label={`ดูโปรไฟล์ ${recipient.fullName}`}
                              onClick={() => {
                                setSelectedCategory(null);
                                onSelectRecipientUser(recipient.studentUserId);
                              }}
                              className="rounded-lg bg-[#1E3A8A] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#172554] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
                            >
                              ดูโปรไฟล์
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end border-t border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#1E293B] dark:bg-[#0F172A] px-6 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:hover:bg-[#334155]"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
