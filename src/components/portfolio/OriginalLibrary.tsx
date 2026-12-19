import type { CSSProperties, RefObject } from "react";
import { QRCodeSVG } from "qrcode.react";
import { X } from "lucide-react";
import plate from "@/assets/library-plate.png.asset.json";
import teacherCutout from "@/assets/teacher-library-cutout.png.asset.json";
import { criteria, toArabicDigits } from "@/data/portfolio";

/** All positions are measured on the user's reference at 768 × 1365 units. */
const W = 768, H = 1365;
const books = [
  [520, 639, 181, 126], [292, 639, 190, 126], [70, 639, 187, 126],
  [524, 788, 183, 136], [291, 788, 190, 136], [56, 788, 202, 136],
  [516, 946, 190, 142], [286, 946, 193, 142], [45, 946, 208, 142],
  [404, 1120, 232, 145], [158, 1120, 232, 145],
] as const;
/** The teacher cut out of the same picture: where she stands, and where her wand star sits inside the cutout. */
const teacher = { x: 0, y: 247.3, w: 240, h: 319.1, starX: 218.7, starY: 58.7 };
const CARD_W = 290;
const pct = (value: number, of: number) => `${value / of * 100}%`;

export function OriginalLibrary({ opening, motion, onOpen, onVisit, onClose, selectedRef, page }: {
  page: number;
  opening: number | null;
  motion: boolean;
  onOpen: (index: number) => void;
  onVisit: (index: number) => void;
  onClose: () => void;
  selectedRef: RefObject<HTMLButtonElement | null>;
}) {
  const openIndex = page >= 2 && page <= criteria.length + 1 ? page - 2 : null;
  const selected = openIndex === null ? undefined : criteria[openIndex];
  const openBook = openIndex === null ? undefined : books[openIndex];
  const target = opening === null || !motion ? undefined : books[opening];
  // The wand star hovers just above the book cover; the tap then swings it down onto the cover.
  const tipX = target ? target[0] + target[2] / 2 : 0;
  const tipY = target ? target[1] + 8 : 0;
  const mirrored = target ? tipX < 250 : false;
  const teacherStyle: CSSProperties = target
    ? { left: pct(mirrored ? tipX - (teacher.w - teacher.starX) : tipX - teacher.starX, W), top: pct(tipY - teacher.starY, H) }
    : { left: pct(teacher.x, W), top: pct(teacher.y, H) };
  const cardLeft = openBook ? Math.max(12, Math.min(W - CARD_W - 12, openBook[0] + openBook[2] / 2 - CARD_W / 2)) : 0;
  const cardTop = openBook ? Math.min(openBook[1] - 70, H - 470) : 0;

  return <section className="original-library" aria-label="كتب المعايير" data-testid="roaming-teacher">
    <img src={plate.url} alt="مكتبة بنفسجية فاتحة فيها كتاب كبير مفتوح وأحد عشر كتابًا للمعايير" width={941} height={1672} fetchPriority="high" />
    {books.map(([x, y, w, h], index) => {
      const item = criteria[index];
      if (!item) return null;
      const animating = opening === index && motion;
      return <button key={item.number} className={`original-book ${animating ? "original-book-opening" : ""} ${openIndex === index ? "original-book-open" : ""}`} style={{ left: pct(x, W), top: pct(y, H), width: pct(w, W), height: pct(h, H) }}
        aria-label={`فتح كتاب المعيار ${toArabicDigits(item.number)}: ${item.title}`} aria-busy={opening === index} onFocus={() => onVisit(index)} onPointerEnter={() => onVisit(index)}
        onClick={event => { selectedRef.current = event.currentTarget; onOpen(index); }}>
        <span className="sr-only">{item.title}</span>
        {animating && <span className="original-cover" aria-hidden="true"><img src={plate.url} alt="" style={{ width: `${W / w * 100}%`, left: `${-x / w * 100}%`, top: `${-y / h * 100}%` }} /></span>}
      </button>;
    })}
    <div className={`original-teacher ${target ? "original-teacher-tapping" : ""} ${mirrored ? "original-teacher-mirrored" : ""}`} style={{ ...teacherStyle, width: pct(teacher.w, W) }} aria-hidden="true" data-testid="library-teacher">
      <img src={teacherCutout.url} alt="" width={294} height={391} key={opening ?? "home"} />
    </div>
    {target && <svg className="original-wand-light" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" key={opening}>
      <circle className="original-contact-pulse" cx={tipX} cy={tipY + 26} r="24" />
    </svg>}
    {selected && openBook && <div className="original-card" role="region" aria-label={`باركود ${selected.title}`} style={{ left: pct(cardLeft, W), top: pct(cardTop, H), width: pct(CARD_W, W) }} key={selected.number}>
      <button type="button" className="original-card-close" onClick={onClose} aria-label="إغلاق الباركود والعودة إلى الكتب"><X size={14} aria-hidden="true" /></button>
      <strong>{toArabicDigits(selected.number)} · {selected.title}</strong>
      <a href={selected.url} target="_blank" rel="noopener noreferrer" aria-label={`باركود ${selected.title}: اضغطي لفتح الشواهد`}>
        <QRCodeSVG value={selected.url} size={160} marginSize={2} level="M" aria-hidden="true" />
      </a>
      <span>اضغطي الباركود لفتح الشواهد</span>
    </div>}
  </section>;
}
