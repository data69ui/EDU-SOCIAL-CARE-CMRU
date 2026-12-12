import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  GraduationCap,
  HeartHandshake,
  PieChart,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  AcademicYear,
  PublicOverviewStats,
  StudentStatusColor,
  YearLevel,
} from '../types/scholarship';
import {
  ACADEMIC_YEARS,
  YEAR_LEVELS,
  getStudentStatusColorMeta,
} from '../utils/scholarshipLogic';
import { useTheme } from '../contexts/ThemeContext';
import { ScholarshipSummarySection } from './ScholarshipSummarySection';

const EMPTY_OVERVIEW: PublicOverviewStats = {
  totalAllStudents: 0,
  filteredTotal: 0,
  approvedCount: 0,
  pendingCount: 0,
  needsRevisionOrRejectedCount: 0,
  draftOrNoAppCount: 0,
  loanCount: 0,
  pdpaConsentedCount: 0,
  gradeRecordsCount: 0,
  averageGpax: '0.00',
  approvedVolunteerHours: 0,
  pendingVolunteerHours: 0,
  colorStatusCounts: {
    red: 0,
    yellow: 0,
    green: 0,
  },
  studentStatusRows: [],
  yearLevelCounts: YEAR_LEVELS.map((yearLevel) => ({ yearLevel, total: 0 })),
  academicYearCounts: [
    { academicYear: '2569', count: 0 },
    { academicYear: '2570', count: 0 },
  ],
  byYearLevel: YEAR_LEVELS.map((yearLevel) => ({
    yearLevel,
    total: 0,
    approved: 0,
    pending: 0,
    draft: 0,
    loanCount: 0,
  })),
  scholarshipSummary: [],
};

const BAR_COLORS_LIGHT = [
  'from-[#1E3A8A] to-[#2563EB]',
  'from-[#2563EB] to-[#38BDF8]',
  'from-[#0284C7] to-[#38BDF8]',
  'from-[#1D4ED8] to-[#60A5FA]',
];

const BAR_COLORS_DARK = [
  'from-[#2563EB] to-[#60A5FA]',
  'from-[#0284C7] to-[#38BDF8]',
  'from-[#1D4ED8] to-[#93C5FD]',
  'from-[#0EA5E9] to-[#7DD3FC]',
];

export function ScholarshipOverviewPanel() {
  const { isDark } = useTheme();
  const [academicYear, setAcademicYear] = useState<AcademicYear | 'all'>('all');
  const [yearLevel, setYearLevel] = useState<YearLevel | 'all'>('all');
  const [statusColorFilter, setStatusColorFilter] = useState<StudentStatusColor | 'all'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [statusPage, setStatusPage] = useState(1);
  const [showAllStatusRows, setShowAllStatusRows] = useState(false);

  const initialCachedOverview = useMemo(
    () => api.getCachedPublicOverviewSync('all', 'all'),
    []
  );
  const [overview, setOverview] = useState<PublicOverviewStats>(
    () => initialCachedOverview ?? EMPTY_OVERVIEW
  );
  const [loading, setLoading] = useState(() => initialCachedOverview === null);
  const [error, setError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'stacked' | 'total' | 'table'>('stacked');
  const [ratioUnit, setRatioUnit] = useState<'count' | 'percent'>('count');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setStatusPage(1);
  }, [academicYear, yearLevel, statusColorFilter, studentSearch]);

  useEffect(() => {
    let cancelled = false;
    if (reloadNonce === 0) {
      const cached = api.getCachedPublicOverviewSync(academicYear, yearLevel);
      if (cached) {
        setOverview(cached);
        setLoading(false);
        setError(null);
        return () => {
          cancelled = true;
        };
      }
    }

    setLoading(true);
    setError(null);
    const run = async () => {
      if (reloadNonce > 0) {
        await api.loadAllDatabase(true);
      }
      return api.getPublicOverview(academicYear, yearLevel);
    };

    run()
      .then((res) => {
        if (!cancelled) {
          setOverview(res.overview);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError((err as Error)?.message || 'ไม่สามารถโหลดภาพรวมข้อมูลทุนได้');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [academicYear, yearLevel, reloadNonce]);

  const approvedRate =
    overview.filteredTotal > 0
      ? Math.round((overview.approvedCount / overview.filteredTotal) * 100)
      : 0;
  const loanRate =
    overview.filteredTotal > 0
      ? Math.round((overview.loanCount / overview.filteredTotal) * 100)
      : 0;
  const maxBucketTotal = Math.max(
    1,
    ...overview.byYearLevel.map((b) => Math.max(b.total, 1))
  );

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const totalForDonut = Math.max(1, overview.filteredTotal);
  const draftAndRevCount =
    overview.draftOrNoAppCount + overview.needsRevisionOrRejectedCount;
  const barPalette = isDark ? BAR_COLORS_DARK : BAR_COLORS_LIGHT;
  const donutSegments = [
    {
      label: 'อนุมัติทุนแล้ว',
      count: overview.approvedCount,
      color: isDark ? '#34D399' : '#10B981',
    },
    {
      label: 'รอพิจารณา',
      count: overview.pendingCount,
      color: isDark ? '#38BDF8' : '#2563EB',
    },
    {
      label: 'ฉบับร่าง / ขอแก้ไข',
      count: draftAndRevCount,
      color: isDark ? '#475569' : '#CBD5E1',
    },
  ];

  let cumulativeOffset = 0;
  const donutArcs = donutSegments.map((seg) => {
    const fraction = overview.filteredTotal > 0 ? seg.count / totalForDonut : 0;
    const strokeLength = fraction * circumference;
    const offset = -cumulativeOffset;
    cumulativeOffset += strokeLength;
    return {
      ...seg,
      pct: Math.round(fraction * 100),
      strokeDasharray: `${strokeLength} ${circumference}`,
      strokeDashoffset: offset,
    };
  });

  const filteredStatusRows = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return (overview.studentStatusRows || []).filter((row) => {
      if (statusColorFilter !== 'all' && row.statusColor !== statusColorFilter) {
        return false;
      }
      if (q) {
        return (
          row.fullName.toLowerCase().includes(q) ||
          row.studentId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [overview.studentStatusRows, statusColorFilter, studentSearch]);

  const STATUS_PAGE_SIZE = 50;
  const totalStatusPages = Math.max(1, Math.ceil(filteredStatusRows.length / STATUS_PAGE_SIZE));
  const safeStatusPage = Math.min(statusPage, totalStatusPages);
  const visibleStatusRows = useMemo(() => {
    if (showAllStatusRows || filteredStatusRows.length <= STATUS_PAGE_SIZE) {
      return filteredStatusRows;
    }
    const start = (safeStatusPage - 1) * STATUS_PAGE_SIZE;
    return filteredStatusRows.slice(start, start + STATUS_PAGE_SIZE);
  }, [filteredStatusRows, safeStatusPage, showAllStatusRows]);
  const statusStartIndex = showAllStatusRows ? 0 : (safeStatusPage - 1) * STATUS_PAGE_SIZE;

  const kpiCards = [
    {
      title: 'นักศึกษาในระบบทั้งหมด',
      value: `${overview.filteredTotal.toLocaleString()} คน`,
      meta: `ทั้งหมด ${overview.totalAllStudents} คน · ยืนยัน PDPA ${overview.pdpaConsentedCount} คน`,
      iconBg: 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-[#172554] dark:text-[#93C5FD]',
      icon: Users,
    },
    {
      title: 'อนุมัติทุนการศึกษาแล้ว',
      value: `${overview.approvedCount.toLocaleString()} คน`,
      meta: `คิดเป็น ${approvedRate}% · เปิดระบบจิตอาสาแล้ว`,
      iconBg: 'bg-[#ECFDF5] text-[#047857] dark:bg-[#064E3B]/60 dark:text-[#6EE7B7]',
      icon: UserCheck,
    },
    {
      title: 'รอพิจารณา / ตรวจสอบ',
      value: `${overview.pendingCount.toLocaleString()} รายการ`,
      meta: `ขอแก้ไข ${overview.needsRevisionOrRejectedCount} · ฉบับร่าง ${overview.draftOrNoAppCount}`,
      iconBg: 'bg-[#F0F9FF] text-[#0369A1] dark:bg-[#0C4A6E]/60 dark:text-[#7DD3FC]',
      icon: Clock,
    },
    {
      title: 'ผู้กู้ยืม กยศ. / จิตอาสา',
      value: `${overview.loanCount.toLocaleString()} คน`,
      meta: `${loanRate}% กู้ กยศ. · จิตอาสาอนุมัติ ${overview.approvedVolunteerHours} ชม.`,
      iconBg: 'bg-[#EEF2FF] text-[#1D4ED8] dark:bg-[#1E1B4B]/60 dark:text-[#A5B4FC]',
      icon: Wallet,
    },
  ];

  const colorSummaryCards: {
    color: StudentStatusColor;
    title: string;
    subtitle: string;
    count: number;
    cardClass: string;
    dotClass: string;
    textClass: string;
  }[] = [
    {
      color: 'red',
      title: 'สถานะสีแดง',
      subtitle: 'เร่งด่วน / ต้องติดตามข้อมูล',
      count: overview.colorStatusCounts?.red ?? 0,
      cardClass:
        'border-rose-200 bg-rose-50/70 dark:border-rose-900/70 dark:bg-rose-950/30',
      dotClass: 'bg-rose-500',
      textClass: 'text-rose-700 dark:text-rose-300',
    },
    {
      color: 'yellow',
      title: 'สถานะสีเหลือง',
      subtitle: 'อยู่ระหว่างตรวจสอบ / พิจารณา',
      count: overview.colorStatusCounts?.yellow ?? 0,
      cardClass:
        'border-amber-200 bg-amber-50/70 dark:border-amber-900/70 dark:bg-amber-950/30',
      dotClass: 'bg-amber-400',
      textClass: 'text-amber-800 dark:text-amber-300',
    },
    {
      color: 'green',
      title: 'สถานะสีเขียว',
      subtitle: 'ข้อมูลครบถ้วน / ผ่านเกณฑ์',
      count: overview.colorStatusCounts?.green ?? 0,
      cardClass:
        'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/70 dark:bg-emerald-950/30',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section className="rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] px-5 py-4 flex flex-wrap items-center justify-between gap-3 surface-card">
        <div className="space-y-0.5">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ภาพรวมข้อมูลทุนการศึกษา สาขาวิชาสังคมศึกษา
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            แสดงข้อมูลเฉพาะผู้ใช้งานที่เข้าสู่ระบบแล้ว เพื่อความปลอดภัยของข้อมูลนักศึกษา
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="auth-overview-year-select" className="sr-only">
            เลือกปีการศึกษา
          </label>
          <select
            id="auth-overview-year-select"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value as AcademicYear | 'all')}
            className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">ทุกปีการศึกษา ({overview.totalAllStudents} คน)</option>
            {ACADEMIC_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                ปีการศึกษา {yr}
              </option>
            ))}
          </select>

          <label htmlFor="auth-overview-level-select" className="sr-only">
            เลือกชั้นปี
          </label>
          <select
            id="auth-overview-level-select"
            value={yearLevel}
            onChange={(e) => setYearLevel(e.target.value as YearLevel | 'all')}
            className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">ทุกชั้นปี</option>
            {YEAR_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] dark:border-[#1D4ED8]/60 dark:bg-[#172554] dark:text-[#93C5FD] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>รีเฟรช</span>
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-xs sm:text-sm text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#3A1519] dark:text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      {/* 3 Status Color Summary Cards */}
      <section
        aria-label="สรุปสถานะนักศึกษาตามแถบสี"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {colorSummaryCards.map((item) => {
          const isActive = statusColorFilter === item.color;
          return (
            <button
              key={item.color}
              type="button"
              onClick={() => setStatusColorFilter(isActive ? 'all' : item.color)}
              className={`rounded-2xl border p-4 sm:p-5 text-left transition-all flex items-center justify-between gap-4 ${item.cardClass} ${
                isActive ? 'ring-2 ring-[#2563EB] dark:ring-[#38BDF8]' : 'hover:shadow-sm'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full shrink-0 ${item.dotClass}`} />
                  <span className={`font-display text-sm font-bold ${item.textClass}`}>
                    {item.title}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {item.subtitle}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`font-display text-2xl font-bold tabular-nums ${item.textClass}`}>
                  {loading ? '—' : item.count.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">คน</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* 4 KPI Cards Row */}
      <section
        aria-label="ตัวชี้วัดภาพรวมทุนการศึกษา"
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
                <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                  {card.title}
                </p>
                <p className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {loading ? '—' : card.value}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-snug">
                  {card.meta}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Clickable Scholarship Summary Cards */}
      <ScholarshipSummarySection
        summary={overview.scholarshipSummary || []}
        loading={loading}
      />

      {/* Student Status Table (Sorted Red -> Yellow -> Green) */}
      <section
        aria-label="ตารางรายชื่อนักศึกษาเรียงตามสถานะสี"
        className="rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 sm:p-6 space-y-4 surface-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6F2] dark:border-[#1E293B] pb-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              รายชื่อนักศึกษาเรียงตามสถานะสี (แดง → เหลือง → เขียว)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              แสดงผล {filteredStatusRows.length.toLocaleString()} รายการ
              {statusColorFilter !== 'all' ? ' · กำลังกรองเฉพาะสีที่เลือก' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="ค้นหาชื่อ / รหัสนักศึกษา..."
                aria-label="ค้นหาชื่อหรือรหัสนักศึกษาในตารางสถานะสี"
                className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#0F172A] pl-8 pr-3 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8]"
              />
            </div>
            {statusColorFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusColorFilter('all')}
                className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] dark:border-[#1D4ED8]/60 dark:bg-[#172554] dark:text-[#93C5FD]"
              >
                แสดงทุกสี
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            กำลังโหลดรายชื่อนักศึกษา...
          </p>
        ) : filteredStatusRows.length === 0 ? (
          <p className="py-6 text-center text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8]">
            ไม่พบรายชื่อนักศึกษาตามเงื่อนไขที่เลือก
          </p>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE6F2] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2.5 pr-3 font-semibold w-12">ที่</th>
                    <th className="py-2.5 pr-3 font-semibold">ชื่อ-นามสกุล</th>
                    <th className="py-2.5 pr-3 font-semibold">รหัสนักศึกษา</th>
                    <th className="py-2.5 pr-3 font-semibold">ชั้นปี</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">สถานะสี</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7] dark:divide-[#1E293B]">
                  {visibleStatusRows.map((row, idx) => {
                    const colorMeta = getStudentStatusColorMeta(row.statusColor);
                    return (
                      <tr
                        key={row.studentUserId}
                        className="hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]/60 transition-colors"
                      >
                        <td className="py-2.5 pr-3 tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                          {statusStartIndex + idx + 1}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {row.fullName}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums font-medium text-[#334155] dark:text-[#CBD5E1]">
                          {row.studentId}
                        </td>
                        <td className="py-2.5 pr-3 text-[#475569] dark:text-[#CBD5E1]">
                          {row.yearLevel}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${colorMeta.badgeClass}`}
                          >
                            <span className={`h-2 w-2 rounded-full ${colorMeta.dotClass}`} />
                            <span>{colorMeta.label}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredStatusRows.length > STATUS_PAGE_SIZE && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF2F7] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="tabular-nums">
                  {showAllStatusRows
                    ? `แสดงทั้งหมด ${filteredStatusRows.length.toLocaleString()} รายการ`
                    : `หน้า ${safeStatusPage} / ${totalStatusPages} (แสดง ${statusStartIndex + 1}–${Math.min(
                        statusStartIndex + visibleStatusRows.length,
                        filteredStatusRows.length
                      )} จาก ${filteredStatusRows.length.toLocaleString()} คน)`}
                </span>
                <div className="flex items-center gap-1.5">
                  {!showAllStatusRows && (
                    <>
                      <button
                        type="button"
                        disabled={safeStatusPage <= 1}
                        onClick={() => setStatusPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2.5 py-1 font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] disabled:opacity-45"
                      >
                        ก่อนหน้า
                      </button>
                      <button
                        type="button"
                        disabled={safeStatusPage >= totalStatusPages}
                        onClick={() => setStatusPage((p) => Math.min(totalStatusPages, p + 1))}
                        className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2.5 py-1 font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] disabled:opacity-45"
                      >
                        ถัดไป
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAllStatusRows((prev) => !prev)}
                    className="rounded-lg border border-[#BFDBFE] dark:border-[#1D4ED8]/60 bg-[#EFF6FF] dark:bg-[#172554]/60 px-2.5 py-1 font-semibold text-[#1E3A8A] dark:text-[#93C5FD] hover:bg-[#DBEAFE]"
                  >
                    {showAllStatusRows ? 'แบ่งหน้า (50/หน้า)' : 'แสดงทั้งหมด'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Analytics Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 sm:p-6 space-y-4 surface-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA]">
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  นักศึกษาแยกตามชั้นปี (ปี 1 - ปี 4)
                </h2>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                คลิกแท่งกราฟเพื่อกรองชั้นปีที่แสดงผล
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-[#EFF6FF] dark:bg-[#0F172A] p-1">
              <button
                type="button"
                onClick={() => setChartMode('stacked')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMode === 'stacked'
                    ? 'bg-[#1E3A8A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                แยกสถานะ
              </button>
              <button
                type="button"
                onClick={() => setChartMode('total')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMode === 'total'
                    ? 'bg-[#1E3A8A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                แท่งรวม
              </button>
              <button
                type="button"
                onClick={() => setChartMode('table')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  chartMode === 'table'
                    ? 'bg-[#1E3A8A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                ตาราง
              </button>
            </div>
          </div>

          {chartMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE6F2] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-2 font-medium">ชั้นปี</th>
                    <th className="py-2 px-2 text-right font-medium">ทั้งหมด</th>
                    <th className="py-2 px-2 text-right font-medium">อนุมัติ</th>
                    <th className="py-2 px-2 text-right font-medium">รอพิจารณา</th>
                    <th className="py-2 pl-2 text-right font-medium">กยศ.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7] dark:divide-[#1E293B] tabular-nums">
                  {overview.byYearLevel.map((row) => (
                    <tr key={row.yearLevel} className="hover:bg-[#F4F8FC] dark:hover:bg-[#1E293B]/60">
                      <td className="py-2.5 pr-2 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {row.yearLevel}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#1E3A8A] dark:text-[#60A5FA]">
                        {row.total}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#047857] dark:text-[#34D399]">
                        {row.approved}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#2563EB] dark:text-[#38BDF8]">
                        {row.pending}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-[#1D4ED8] dark:text-[#93C5FD]">
                        {row.loanCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {chartMode === 'stacked' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981] dark:bg-[#34D399]" />
                      <span>อนุมัติแล้ว</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#2563EB] dark:bg-[#38BDF8]" />
                      <span>รอพิจารณา</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1] dark:bg-[#475569]" />
                      <span>ฉบับร่าง</span>
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    แสดงจำนวนนักศึกษาทั้งหมดแยกตามชั้นปี
                  </span>
                )}
                {yearLevel !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setYearLevel('all')}
                    className="ml-auto text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                  >
                    แสดงทุกชั้นปี
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-3 items-end h-52 border-b border-[#DCE6F2] dark:border-[#1E293B] pt-6 px-1">
                {overview.byYearLevel.map((bucket, idx) => {
                  const heightPct = Math.round((bucket.total / maxBucketTotal) * 100);
                  const approvedPct =
                    bucket.total > 0 ? Math.round((bucket.approved / bucket.total) * 100) : 0;
                  const pendingPct =
                    bucket.total > 0 ? Math.round((bucket.pending / bucket.total) * 100) : 0;
                  const isSelected = yearLevel === bucket.yearLevel;

                  return (
                    <button
                      key={bucket.yearLevel}
                      type="button"
                      onClick={() => setYearLevel(isSelected ? 'all' : bucket.yearLevel)}
                      className="group flex flex-col items-center justify-end h-full gap-1.5 rounded-lg focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                    >
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                        {bucket.total}
                      </span>
                      <div className="w-full max-w-[46px] h-36 flex items-end justify-center">
                        {bucket.total > 0 ? (
                          <div
                            style={{ height: `${Math.max(heightPct, 14)}%` }}
                            className={`w-full rounded-t-lg overflow-hidden flex flex-col-reverse border transition-transform duration-200 group-hover:scale-[1.03] ${
                              isSelected
                                ? 'border-[#1E3A8A] dark:border-[#38BDF8] ring-2 ring-[#2563EB]/40'
                                : 'border-transparent'
                            }`}
                          >
                            {chartMode === 'stacked' ? (
                              <>
                                {bucket.approved > 0 && (
                                  <div
                                    style={{ height: `${approvedPct}%` }}
                                    className="w-full bg-[#10B981] dark:bg-[#34D399]"
                                  />
                                )}
                                {bucket.pending > 0 && (
                                  <div
                                    style={{ height: `${pendingPct}%` }}
                                    className="w-full bg-[#2563EB] dark:bg-[#38BDF8]"
                                  />
                                )}
                                {bucket.draft > 0 && (
                                  <div className="w-full flex-1 bg-[#CBD5E1] dark:bg-[#475569]" />
                                )}
                              </>
                            ) : (
                              <div
                                className={`w-full h-full bg-gradient-to-t ${
                                  barPalette[idx % barPalette.length]
                                }`}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-1.5 rounded-t bg-[#E2E8F0] dark:bg-[#1E293B]" />
                        )}
                      </div>
                      <span
                        className={`pb-2 text-xs font-medium ${
                          isSelected
                            ? 'text-[#1E3A8A] dark:text-[#60A5FA] font-semibold'
                            : 'text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {bucket.yearLevel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* SVG Donut Chart */}
        <div className="xl:col-span-4 rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 sm:p-6 space-y-4 surface-card">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[#1E3A8A] dark:text-[#60A5FA]">
                <PieChart className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  สัดส่วนสถานะการขอทุน
                </h2>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">แสดงสถานะคำร้องทั้งหมด</p>
            </div>

            <div className="inline-flex rounded-xl bg-[#EFF6FF] dark:bg-[#0F172A] p-1">
              <button
                type="button"
                onClick={() => setRatioUnit('count')}
                className={`rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  ratioUnit === 'count'
                    ? 'bg-[#1E3A8A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                จำนวน
              </button>
              <button
                type="button"
                onClick={() => setRatioUnit('percent')}
                className={`rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  ratioUnit === 'percent'
                    ? 'bg-[#1E3A8A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] hover:text-[#1E3A8A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                }`}
              >
                %
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-5 py-2">
            <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="transparent"
                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                  strokeWidth="18"
                />
                {overview.filteredTotal > 0 &&
                  donutArcs.map(
                    (arc) =>
                      arc.count > 0 && (
                        <circle
                          key={arc.label}
                          cx="66"
                          cy="66"
                          r={radius}
                          fill="transparent"
                          stroke={arc.color}
                          strokeWidth="18"
                          strokeDasharray={arc.strokeDasharray}
                          strokeDashoffset={arc.strokeDashoffset}
                        />
                      )
                  )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {overview.filteredTotal}
                </span>
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">คน</span>
              </div>
            </div>

            <div className="w-full space-y-3">
              {donutArcs.map((arc) => (
                <div key={arc.label} className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1]">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: arc.color }}
                    />
                    <span>{arc.label}</span>
                  </span>
                  <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {ratioUnit === 'count' ? `${arc.count} คน` : `${arc.pct}%`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Academic & Volunteer Highlights */}
        <div className="xl:col-span-3 rounded-2xl border border-[#DCE6F2] bg-white dark:border-[#1E293B] dark:bg-[#111827] p-5 sm:p-6 space-y-4 surface-card">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            ผลการเรียน &amp; จิตอาสา
          </h2>

          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#1E293B] dark:bg-[#0F172A] p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A] dark:bg-[#172554] dark:text-[#93C5FD]">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">เกรดเฉลี่ยสะสม (GPAX)</p>
                <p className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {overview.averageGpax}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  บันทึกแล้ว {overview.gradeRecordsCount} ภาคเรียน
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#DCE6F2] bg-[#F4F8FC] dark:border-[#1E293B] dark:bg-[#0F172A] p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F9FF] text-[#0369A1] dark:bg-[#0C4A6E]/60 dark:text-[#7DD3FC]">
                <HeartHandshake className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">ชั่วโมงจิตอาสา (อนุมัติ)</p>
                <p className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {overview.approvedVolunteerHours} ชม.
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  รออนุมัติ {overview.pendingVolunteerHours} ชม.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
