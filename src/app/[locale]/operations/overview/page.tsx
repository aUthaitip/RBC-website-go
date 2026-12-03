import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { services } from "@/lib/service-menu";

const tasks = {
  bundle: [
    "Set flight and stay package rates",
    "จัดเที่ยวบินและตั้งราคาที่พักสำหรับแพ็กเกจ",
    "设置机票与住宿套餐价格",
  ],
  hotel: [
    "Publish rooms, dates and stay rates",
    "ลงห้องพัก วันเข้าพัก และราคา",
    "发布房型、日期和房价",
  ],
  flight: [
    "Publish departures, seats and fares",
    "ลงรอบบิน จำนวนที่นั่ง และค่าโดยสาร",
    "发布航班、座位和票价",
  ],
  activities: [
    "Manage Chao Phraya departures and tickets",
    "จัดรอบเรือเจ้าพระยา ราคาตั๋ว และการรับชำระ",
    "管理湄南河班次、船票与收款",
  ],
  car: [
    "Publish rental cars and starting prices",
    "จัดการรายการรถเช่าและราคาเริ่มต้น",
    "管理租车及起价",
  ],
  boat: [
    "Publish private boats and charter rates",
    "จัดการเรือเหมาลำและราคาเช่า",
    "管理包船和租赁价格",
  ],
  jet: [
    "Review charter enquiries and send offers",
    "ตรวจคำขอเช่าเครื่องบินและส่งใบเสนอราคา",
    "查看包机需求并报价",
  ],
};
export default async function OperationsOverview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const language = locale === "th" ? "th" : locale === "zh" ? "zh" : "en";
  const index = language === "th" ? 1 : language === "zh" ? 2 : 0;
  return (
    <main className="business-page">
      <header className="business-heading">
        <h1>
          {
            ["Service management", "จัดการบริการ RBC GO", "RBC GO 服务管理"][
              index
            ]
          }
        </h1>
      </header>
      <nav
        aria-label={
          ["Booking services", "บริการที่เปิดให้จอง", "预订服务"][index]
        }
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {services.map(({ id, icon: Icon, manage, ...labels }) => (
          <Link
            className="staff-service"
            key={id}
            href={`/${locale}/operations/${manage}`}
          >
            <Icon className="staff-service-icon" aria-hidden="true" />
            <span>
              <strong>{labels[language]}</strong>
              <small>{tasks[id][index]}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
