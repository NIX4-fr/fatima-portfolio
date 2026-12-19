import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Download, ExternalLink, Library, Bookmark, ClipboardCheck, Users, HeartHandshake, Shapes, TrendingUp, CalendarCheck, MonitorSmartphone, Sprout, Presentation, ChartPie, ListChecks, Mail, Volume2, VolumeX, Pause, Play, type LucideIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import voice1 from "@/assets/teacher-measure-1.mp3.asset.json";
import voice2 from "@/assets/teacher-measure-2.mp3.asset.json";
import voice3 from "@/assets/teacher-measure-3.mp3.asset.json";
import voice4 from "@/assets/teacher-measure-4.mp3.asset.json";
import voice5 from "@/assets/teacher-measure-5.mp3.asset.json";
import voice6 from "@/assets/teacher-measure-6.mp3.asset.json";
import voice7 from "@/assets/teacher-measure-7.mp3.asset.json";
import voice8 from "@/assets/teacher-measure-8.mp3.asset.json";
import voice9 from "@/assets/teacher-measure-9.mp3.asset.json";
import voice11 from "@/assets/teacher-measure-11.mp3.asset.json";
import voice10 from "@/assets/teacher-measure-10.mp3.asset.json";
import chime from "@/assets/envelope-bell-whisper.mp3.asset.json";
import { OriginalLibrary } from "@/components/portfolio/OriginalLibrary";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { criteria, teacher, introduction, introductionQuote, conclusion, conclusionQuote, toArabicDigits } from "@/data/portfolio";

/** How long the teacher walks to the book, taps it and its cover opens before the barcode shows. */
export const OPENING_MS = 650;
const voices = [voice1, voice2, voice3, voice4, voice5, voice6, voice7, voice8, voice9, voice10, voice11];
const sealIcons: readonly LucideIcon[] = [ClipboardCheck, Users, HeartHandshake, Shapes, TrendingUp, CalendarCheck, MonitorSmartphone, Sprout, Presentation, ChartPie, ListChecks];
const sparks = [[-150, -70, 0], [-96, -140, .06], [-40, -175, .02], [22, -185, .1], [84, -150, .04], [146, -84, .08], [-120, -20, .14], [118, -24, .12], [-10, -110, .18], [56, -64, .16]] as const;

export function safeCardPage(page: number) {
  return Number.isFinite(page) ? Math.max(0, Math.min(criteria.length + 2, Math.trunc(page))) : 0;
}

export function PortfolioCard({ page: rawPage, onPage }: { page: number; onPage: (page: number) => void }) {
  const page = safeCardPage(rawPage);
  const [sound, setSound] = useState(true);
  const [motion, setMotion] = useState(false);
  const tour = 0;
  const [visiting, setVisiting] = useState<number | null>(null);
  useEffect(() => { setMotion(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const [opening, setOpening] = useState<number | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  useEffect(() => { if (page === 0) setOpening(null); }, [page]);
  useEffect(() => () => window.clearTimeout(openTimer.current), []);
  const active = opening ?? visiting ?? tour;
  const guide = criteria[active];
  const audioRef = useRef<HTMLAudioElement>(null);
  const voiceRef = useRef<HTMLAudioElement>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const voiceAllowed = useRef(true);
  voiceAllowed.current = voiceEnabled;
  const speak = (number: number) => {
    const audio = voiceRef.current;
    const source = voices[number - 1];
    if (!audio) return;
    audio.pause();
    if (!voiceAllowed.current || !source) return;
    audio.src = source.url; audio.volume = .65; audio.currentTime = 0;
    void audio.play().catch(() => { /* Text remains available when sound is blocked. */ });
  };
  useEffect(() => { if (page === 0) voiceRef.current?.pause(); }, [page]);
  const playChime = () => {
    const audio = audioRef.current;
    if (!sound || !audio) return;
    audio.volume = .13;
    audio.currentTime = 0;
    void audio.play().catch(() => { /* Sound is optional; opening the letter never depends on playback. */ });
  };
  const libraryRef = useRef<HTMLButtonElement>(null);
  const selectedBookRef = useRef<HTMLButtonElement | null>(null);
  const criterion = page >= 2 && page <= criteria.length + 1 ? criteria[page - 2] : undefined;
  const closing = page === criteria.length + 2;
  const title = criterion?.title ?? (closing ? "الخاتمة" : "المقدمة");
  const SealIcon = criterion ? sealIcons[criterion.number - 1] ?? Mail : closing ? Bookmark : BookOpen;
  const go = (next: number) => onPage(safeCardPage(next));

  return <div className={`library-stage book-library original-stage ${motion ? "" : "motion-paused"}`}>
    <audio ref={audioRef} src={chime.url} preload="auto" aria-hidden="true" />
    <audio ref={voiceRef} data-testid="teacher-voice" preload="none" aria-hidden="true" />
    <header className="library-bar"><span className="inline-flex items-center gap-2"><Library size={18} aria-hidden="true" /> مكتبة الأثر</span><span>{teacher.year}</span></header>
    <main className="library-main">
      <div className="teacher-controls"><Button variant="ghost" size="sm" onClick={() => { voiceRef.current?.pause(); setVoiceEnabled(!voiceEnabled); }}>{voiceEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}{voiceEnabled ? "كتم صوت المعلمة" : "تشغيل صوت المعلمة"}</Button><Button variant="ghost" size="sm" aria-pressed={!sound} onClick={() => { audioRef.current?.pause(); setSound(!sound); }}>{sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}{sound ? "كتم النغمة" : "تشغيل النغمة"}</Button><Button variant="ghost" size="sm" aria-pressed={!motion} onClick={() => setMotion(!motion)}>{motion ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}{motion ? "إيقاف الحركة" : "تشغيل الحركة"}</Button></div>
      <OriginalLibrary page={page} opening={opening} motion={motion} selectedRef={selectedBookRef} onVisit={setVisiting} onClose={() => { voiceRef.current?.pause(); go(0); }} onOpen={index => {
        if (opening !== null) return;
        window.clearTimeout(openTimer.current);
        const item = criteria[index];
        if (!item) return;
        voiceRef.current?.pause(); playChime();
        if (!motion) { go(item.number + 1); speak(item.number); return; }
        setOpening(index);
        openTimer.current = window.setTimeout(() => { setOpening(null); go(item.number + 1); speak(item.number); }, OPENING_MS);
      }} />
      {criterion && <div className="book-reader-tools original-reader-tools">
        <Button variant="ghost" disabled={page === 2} onClick={() => { go(page - 1); speak(page - 2); }}>السابق</Button>
        <Button variant="outline" onClick={() => go(0)}>العودة إلى الكتب</Button>
        <Button variant="ghost" onClick={() => speak(criterion.number)} disabled={!voiceEnabled}>إعادة سماع قياس الأثر</Button>
        <Button variant="ghost" disabled={page === 12} onClick={() => { go(page + 1); speak(page); }}>التالي</Button>
      </div>}
      <p className="shelf-hint original-hint" data-testid="teacher-explanation"><strong>{guide?.title}</strong><br />{guide?.measure}</p>
      <div className="library-actions"><Button ref={libraryRef} variant="ghost" onClick={() => { selectedBookRef.current = null; go(1); }}><BookOpen aria-hidden="true" /> مقدمة الملف</Button><span aria-hidden="true">·</span><Button variant="ghost" onClick={() => go(criteria.length + 2)}>الخاتمة <Bookmark aria-hidden="true" /></Button></div>
      <footer className="library-footer"><a href="/downloads/portfolio-fatima.pdf" download="ملف الأداء الوظيفي - فاطمة سعيد الزهراني.pdf"><Download size={16} aria-hidden="true" /> تنزيل ملف الأداء PDF</a><p className="sound-credit">النغمة: <span lang="en">Powered by ElevenLabs</span></p><p>{teacher.authority.join(" · ")}</p><p>{teacher.shortName} · <span dir="ltr">{teacher.yearGregorian}</span></p></footer>
    </main>
    <Dialog open={page === 1 || closing} onOpenChange={open => { if (!open) go(0); }}>
      <DialogContent className={`open-book-dialog letter-dialog ${motion ? "" : "motion-paused"}`} dir="rtl" onCloseAutoFocus={event => { event.preventDefault(); (selectedBookRef.current ?? libraryRef.current)?.focus(); }}>
        <DialogDescription className="sr-only">كتاب مفتوح يعرض {title}، مع التنقل والعودة إلى الكتب.</DialogDescription>
        <div className={`letter-scene ${criterion ? `book-tone-${criterion.number - 1}` : ""}`} key={page}>
          <article className="letter-card">
            <span className="letter-stamp" aria-hidden="true"><SealIcon size={20} /></span>
            <p className="leaf-eyebrow">{criterion ? `المعيار ${toArabicDigits(criterion.number)} من ١١` : "ملف الأداء الوظيفي"}</p>
            <DialogTitle className="letter-title">{criterion ? <a href={criterion.url} target="_blank" rel="noopener noreferrer">{title}</a> : title}</DialogTitle>
            {criterion ? <>
              <p className="letter-impact">{criterion.impact}</p>
              <p className="letter-measure">{criterion.measure}</p>
              <Button variant="ghost" size="sm" onClick={() => speak(criterion.number)} disabled={!voiceEnabled}><Volume2 aria-hidden="true" /> إعادة سماع قياس الأثر</Button>
              <a className="book-qr" href={criterion.url} target="_blank" rel="noopener noreferrer" aria-label={`باركود ${criterion.title}: اضغطي لفتح الشواهد`}><QRCodeSVG value={criterion.url} size={148} marginSize={2} level="M" aria-hidden="true" /></a>
              <p className="letter-hint">اضغطي الباركود أو اسم المعيار، أو امسحيه بالجوال</p>
              <Button asChild className="h-11 rounded-full px-6"><a href={criterion.url} target="_blank" rel="noopener noreferrer">فتح الشواهد <ExternalLink aria-hidden="true" /></a></Button>
              <p className="letter-note">تُفتح في نافذة جديدة وفق صلاحيات Google Drive الحالية.</p>
            </> : <>
              <div className="leaf-text">{(closing ? conclusion : introduction).map(text => <p key={text}>{text}</p>)}</div>
              <blockquote className="leaf-quote">{closing ? conclusionQuote : introductionQuote}</blockquote>
              {!closing && <Button onClick={() => go(0)} className="rounded-full">استكشفي كتب المعايير <ArrowLeft aria-hidden="true" /></Button>}
            </>}
          </article>
          <span className="scene-back" aria-hidden="true" /><span className="scene-flap" aria-hidden="true" /><span className="scene-front" aria-hidden="true" />
          <span className="scene-seal" aria-hidden="true"><SealIcon size={20} /></span>
          <span className="scene-sparks" aria-hidden="true">{sparks.map(([dx, dy, delay], i) => <i key={i} style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--d": `${.55 + delay}s`, "--s": `${12 + (i % 3) * 5}px`, "--c": i % 2 ? "var(--volume)" : "var(--envelope-gold)" } as CSSProperties} />)}</span>
        </div>
        <div className="book-reader-tools"><Button variant="ghost" disabled={page === 1} onClick={() => { voiceRef.current?.pause(); go(page - 1); if (page >= 3) speak(page - 2); }}><ArrowRight aria-hidden="true" /> السابق</Button><Button variant="outline" className="rounded-full" onClick={() => go(0)}><Library aria-hidden="true" /> العودة إلى الكتب</Button><Button variant="ghost" disabled={closing} onClick={() => { voiceRef.current?.pause(); go(page + 1); if (page <= criteria.length) speak(page); }}>التالي <ArrowLeft aria-hidden="true" /></Button></div>
      </DialogContent>
    </Dialog>
  </div>;
}
