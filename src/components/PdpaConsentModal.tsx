import { ShieldCheck, PhoneCall, Mail } from 'lucide-react';

interface PdpaConsentModalProps {
  declined: boolean;
  onConsent: () => void;
  onDecline: () => void;
}

export function PdpaConsentModal({
  declined,
  onConsent,
  onDecline,
}: PdpaConsentModalProps) {
  return (
    <section className="rounded-2xl border border-[#DCE6F2] dark:border-[#334155] bg-white dark:bg-[#111827] p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE6F2] dark:border-[#334155] pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1E3A8A] dark:text-[#7DD3FC]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#1E3A8A] dark:text-[#7DD3FC]">
              นโยบายการคุ้มครองข้อมูลส่วนบุคคล (Privacy Policy / PDPA)
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              EDU SOCIAL CARE CMRU โดยงานทุนการศึกษา &amp; กยศ. สาขาวิชาสังคมศึกษา
              คณะครุศาสตร์ มหาวิทยาลัยราชภัฏเชียงใหม่
            </p>
          </div>
        </div>
      </div>

      <div className="max-h-[420px] overflow-y-auto rounded-xl border border-[#DCE6F2] dark:border-[#334155] bg-[#F4F8FC] dark:bg-[#0F172A] p-5 space-y-4 text-sm leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            1. วัตถุประสงค์ในการเก็บรวบรวมข้อมูล
          </h3>
          <p className="mt-1">
            เว็บไซต์นี้จัดทำขึ้นเพื่อให้บริการด้านข้อมูลทุนการศึกษาและกองทุนเงินให้กู้ยืมเพื่อการศึกษา
            (กยศ.) แก่นักศึกษาสาขาวิชาสังคมศึกษา คณะครุศาสตร์ มหาวิทยาลัยราชภัฏเชียงใหม่
            โดยมีวัตถุประสงค์ในการเก็บรวบรวม ใช้ และประมวลผลข้อมูลส่วนบุคคล
            เพื่อดำเนินงานด้านทุนการศึกษา การตรวจสอบคุณสมบัติ การติดตามสถานะการสมัคร
            และการบันทึกกิจกรรมจิตอาสา
          </p>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            2. ข้อมูลส่วนบุคคลที่จัดเก็บ
          </h3>
          <ul className="mt-1 list-disc pl-5 space-y-1">
            <li>ข้อมูลทั่วไป เช่น ชื่อ-นามสกุล รหัสนักศึกษา วันเดือนปีเกิด และข้อมูลการติดต่อ</li>
            <li>ข้อมูลด้านการศึกษา เช่น ชั้นปี ผลการเรียนเฉลี่ย (GPA) และประวัติการศึกษา</li>
            <li>ข้อมูลครอบครัว เช่น ข้อมูลบิดา มารดา ผู้ปกครอง และข้อมูลประกอบการพิจารณาทุน</li>
            <li>เอกสารประกอบการสมัคร เช่น รูปถ่าย เอกสารผลการศึกษา และหลักฐานทางการเงิน</li>
            <li>ข้อมูลการสมัครทุน เช่น ประเภททุน วันที่สมัคร และสถานะการพิจารณา</li>
            <li>ข้อมูลกิจกรรมจิตอาสา เช่น รายละเอียดกิจกรรม ภาพถ่าย และหลักฐานการเข้าร่วมกิจกรรม</li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            3. วัตถุประสงค์ในการใช้ข้อมูล
          </h3>
          <ol className="mt-1 list-decimal pl-5 space-y-1">
            <li>จัดทำฐานข้อมูลนักศึกษาและข้อมูลพื้นฐาน</li>
            <li>ดำเนินการรับสมัครและพิจารณาทุนการศึกษา</li>
            <li>ตรวจสอบคุณสมบัติและเอกสารประกอบการสมัคร</li>
            <li>ติดตามความคืบหน้าและแจ้งผลการพิจารณาทุน</li>
            <li>จัดเก็บข้อมูลกิจกรรมจิตอาสาและประเมินผลการเข้าร่วมกิจกรรม</li>
            <li>จัดทำรายงานและสถิติสำหรับการบริหารจัดการภายในสาขาวิชา</li>
            <li>ติดต่อประสานงานกับนักศึกษาและผู้เกี่ยวข้อง</li>
          </ol>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            4. การเปิดเผยข้อมูลส่วนบุคคล
          </h3>
          <p className="mt-1">
            เว็บไซต์จะไม่เปิดเผยข้อมูลส่วนบุคคลแก่บุคคลภายนอกโดยไม่มีเหตุอันชอบด้วยกฎหมาย
            เว้นแต่เป็นกรณีที่จำเป็นต่อการดำเนินงานตามวัตถุประสงค์ที่แจ้งไว้
            หรือเป็นการปฏิบัติตามกฎหมายและคำสั่งของหน่วยงานที่มีอำนาจ
            การเข้าถึงข้อมูลภายในระบบจะจำกัดเฉพาะนักศึกษา อาจารย์
            และผู้ดูแลระบบตามสิทธิ์ที่ได้รับมอบหมาย
          </p>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            5. มาตรการรักษาความมั่นคงปลอดภัย
          </h3>
          <ul className="mt-1 list-disc pl-5 space-y-1">
            <li>กำหนดสิทธิ์การเข้าถึงข้อมูลตามบทบาทของผู้ใช้งาน</li>
            <li>ใช้ระบบบัญชีผู้ใช้และรหัสผ่านในการเข้าสู่ระบบ</li>
            <li>จำกัดการเข้าถึงเอกสารและหลักฐานส่วนบุคคล</li>
            <li>จัดเก็บข้อมูลในระบบที่มีการควบคุมการเข้าถึง</li>
            <li>ดำเนินการตรวจสอบและปรับปรุงมาตรการรักษาความปลอดภัยอย่างเหมาะสม</li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            6. ระยะเวลาในการเก็บรักษาข้อมูล
          </h3>
          <p className="mt-1">
            เว็บไซต์จะเก็บรักษาข้อมูลส่วนบุคคลเท่าที่จำเป็นต่อวัตถุประสงค์ในการดำเนินงานด้านทุนการศึกษาและ
            กยศ. หรือตามระยะเวลาที่กฎหมายและระเบียบที่เกี่ยวข้องกำหนด เมื่อพ้นระยะเวลาที่จำเป็น
            จะดำเนินการลบ ทำลาย หรือทำให้ข้อมูลไม่สามารถระบุตัวบุคคลได้ตามความเหมาะสม
          </p>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            7. สิทธิของเจ้าของข้อมูลส่วนบุคคล
          </h3>
          <ul className="mt-1 list-disc pl-5 space-y-1">
            <li>สิทธิในการขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคล</li>
            <li>สิทธิในการขอแก้ไขข้อมูลให้ถูกต้องและเป็นปัจจุบัน</li>
            <li>สิทธิในการขอลบหรือทำลายข้อมูลตามเงื่อนไขของกฎหมาย</li>
            <li>สิทธิในการขอระงับการใช้ข้อมูลส่วนบุคคล</li>
            <li>สิทธิในการคัดค้านการเก็บรวบรวม ใช้ หรือเปิดเผยข้อมูล</li>
            <li>สิทธิในการถอนความยินยอม ในกรณีที่การประมวลผลข้อมูลอาศัยความยินยอม</li>
            <li>สิทธิในการร้องเรียนต่อหน่วยงานที่มีอำนาจตามกฎหมาย</li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[#1E3A8A] dark:text-[#7DD3FC]">
            8. การติดต่อสอบถาม
          </h3>
          <p className="mt-1">
            หน่วยงาน: งานทุนการศึกษา และ กยศ. สาขาวิชาสังคมศึกษา · คณะ: คณะครุศาสตร์
            มหาวิทยาลัยราชภัฏเชียงใหม่ · อีเมล: socialcare.edu@g.cmru.ac.th · ช่องทางติดต่อ:
            ห้องพักอาจารย์สาขาวิชาสังคมศึกษา อาคารคณะครุศาสตร์ มหาวิทยาลัยราชภัฏเชียงใหม่
          </p>
        </div>
      </div>

      {declined && (
        <div
          role="alert"
          className="rounded-xl border border-[#F59E0B] dark:border-amber-700/70 bg-[#FFFBEB] dark:bg-amber-950/40 p-4 text-sm text-[#92400E] dark:text-amber-200 space-y-2"
        >
          <p className="font-display font-semibold">
            ท่านเลือกไม่ยินยอมในการประมวลผลข้อมูลส่วนบุคคล
          </p>
          <p>
            ระบบไม่สามารถดำเนินการกรอกข้อมูลพื้นฐานและสมัครทุนการศึกษาในส่วนที่จำเป็นต้องใช้ข้อมูลส่วนบุคคลได้
            หากต้องการสอบถามเพิ่มเติมหรือขอใช้สิทธิ กรุณาติดต่อเจ้าหน้าที่โดยตรง:
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              socialcare.edu@g.cmru.ac.th
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              ห้องพักอาจารย์สาขาวิชาสังคมศึกษา คณะครุศาสตร์ มร.ชม.
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onDecline}
          className="rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F8FC] dark:hover:bg-[#334155] transition-colors"
        >
          ไม่ยินยอม
        </button>
        <button
          type="button"
          onClick={onConsent}
          className="rounded-lg bg-[#1E3A8A] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#172554] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] transition-colors"
        >
          ยินยอม และดำเนินการกรอกข้อมูลพื้นฐาน
        </button>
      </div>
    </section>
  );
}
