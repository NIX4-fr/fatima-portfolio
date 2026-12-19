import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";
import logo from "../src/assets/logo.png.asset.json";
import { teacher, criteria, introduction, introductionQuote, conclusion, conclusionQuote, formulas, toArabicDigits } from "../src/data/portfolio";

// Keep source content in portfolio.ts; this script only lays it out for paper.
const output = process.env["PDF_WORK_DIR"] ?? "/tmp/portfolio-pdf";
mkdirSync(output, { recursive: true });
const font = readFileSync(process.env["PDF_FONT_PATH"] ?? "/usr/share/fonts/noto/NotoSansArabicUI.ttf").toString("base64");
const groups = Array.from({ length: Math.ceil(criteria.length / 3) }, (_, i) => criteria.slice(i * 3, i * 3 + 3));
const pageCount = groups.length + 4;

function Atom() {
  return <svg viewBox="0 0 200 140" width="190" height="130" aria-hidden="true">
    {[0, 60, -60].map(angle => <ellipse key={angle} cx="100" cy="70" rx="88" ry="30" fill="none" stroke="currentColor" strokeWidth="1.5" transform={`rotate(${angle} 100 70)`} />)}
    <circle cx="100" cy="70" r="9" fill="currentColor" />
    <circle cx="188" cy="70" r="5" fill="currentColor" />
  </svg>;
}

function Page({ number, title, children, cover = false }: { number: number; title: string; children: React.ReactNode; cover?: boolean }) {
  return <section className={`page ${cover ? "cover" : ""}`}>
    {!cover && <header><span>{teacher.shortName} · {teacher.specialty}</span><span>{teacher.year} · ملف الأداء الوظيفي</span></header>}
    <main>{!cover && <><p className="eyebrow">ملف الأداء الوظيفي</p><h1>{title}</h1><div className="rule" /></>}{children}</main>
    <footer><span>{teacher.workplace} · {teacher.year}</span><span>{toArabicDigits(number)} / {toArabicDigits(pageCount)}</span></footer>
  </section>;
}

const markup = renderToStaticMarkup(<>
  <Page number={1} title="الغلاف" cover>
    <div className="cover-authority">{teacher.authority.map(line => <p key={line}>{line}</p>)}</div>
    <div className="cover-atom"><Atom /></div>
    <p className="eyebrow">توثيق العطاء · امتداد الأثر</p>
    <h1 className="cover-title">ملف<br /><strong>الأداء الوظيفي</strong></h1>
    <p className="cover-year">{teacher.year} <span dir="ltr">{teacher.yearGregorian}</span></p>
    <div className="cover-details"><h2>{teacher.name}</h2><p>{teacher.specialty} · {teacher.jobTitle}</p><p>{teacher.workplace}</p></div>
    <img className="logo" src={`http://localhost:8080${logo.url}`} alt={teacher.shortName} width="230" height="125" />
    <div className="formulas" dir="ltr">{formulas.join("    ·    ")}</div>
  </Page>
  <Page number={2} title="المقدمة">
    <p className="bismillah">بسم الله الرحمن الرحيم</p>
    <div className="prose">{introduction.map(text => <p key={text}>{text}</p>)}</div>
    <blockquote>{introductionQuote}</blockquote>
    <div className="watermark"><Atom /></div>
  </Page>
  <Page number={3} title="دليل المعايير">
    <p className="lead">أحد عشر معيارًا توثّق الممارسات المهنية، مع وصول مباشر إلى شواهد كل معيار.</p>
    <div className="contents"><div className="contents-head"><span>المعيار</span><span>الصفحة</span></div>
      {criteria.map((c, i) => <div className="contents-row" key={c.number}><span className="badge">{toArabicDigits(c.number)}</span><span>{c.title}</span><span className="page-number">{toArabicDigits(4 + Math.floor(i / 3))}</span></div>)}
    </div>
    <aside>في النسخة الرقمية: اضغطي على «فتح الشواهد» لزيارة Google Drive.<br />في النسخة المطبوعة: امسحي الباركود بكاميرا الجوال.<br />الوصول للشواهد يخضع لصلاحيات المشاركة الحالية في Google Drive.</aside>
  </Page>
  {groups.map((group, i) => <Page key={i} number={4 + i} title="معايير الأداء وشواهدها">
    <p className="lead">المعايير {group.map(c => toArabicDigits(c.number)).join(" · ")}</p>
    <div className="criteria">{group.map(c => <article key={c.number}>
      <div className="criterion-text"><p className="eyebrow">المعيار {toArabicDigits(c.number)}</p><h2><a className="title-link" href={c.url}>{c.title}</a></h2><p className="impact"><b>الأثر: </b>{c.impact}</p><p className="impact">{c.measure}</p><a href={c.url}>فتح الشواهد في Google Drive ↗</a></div>
      <div className="qr"><a href={c.url}><QRCodeSVG value={c.url} size={120} level="M" marginSize={4} fgColor="#000000" bgColor="#ffffff" /></a><p>امسحي أو اضغطي لفتح الشواهد</p></div>
    </article>)}</div>
    <aside>الباركود والرابط يفتحان الشواهد نفسها؛ لا تتضمن هذه النسخة محتويات مجلدات Google Drive.</aside>
  </Page>)}
  <Page number={pageCount} title="الخاتمة">
    <div className="prose closing">{conclusion.map(text => <p key={text}>{text}</p>)}</div>
    <blockquote>{conclusionQuote}</blockquote>
    <div className="signature"><img className="logo" src={`http://localhost:8080${logo.url}`} alt={teacher.shortName} width="230" height="125" /><h2>{teacher.name}</h2><p>{teacher.specialty} · {teacher.jobTitle}</p></div>
  </Page>
</>);

const css = `
@font-face {font-family:Portfolio;src:url(data:font/ttf;base64,${font}) format('truetype');font-weight:100 900}
@page {size:A4;margin:0}
*{box-sizing:border-box}body{margin:0;font-family:Portfolio,sans-serif;color:#25273e;font-size:11pt;line-height:1.85;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;position:relative;padding:18mm 18mm 22mm;background:#fff;break-after:page;overflow:hidden}.page:last-child{break-after:auto}
header{display:flex;justify-content:space-between;border-bottom:1px solid #e4d9b9;padding-bottom:4mm;margin-bottom:10mm;font-size:8pt;color:#6c6b7a}
footer{position:absolute;bottom:10mm;left:18mm;right:18mm;display:flex;justify-content:space-between;border-top:1px solid #e4d9b9;padding-top:3mm;font-size:8pt;color:#6c6b7a}
h1,h2,p{margin:0}h1{font-size:26pt;line-height:1.5;color:#292541}h2{font-size:15pt;line-height:1.65}.eyebrow{font-size:9pt;color:#8e702f;font-weight:bold;letter-spacing:.3px}.rule{height:3px;width:28mm;background:linear-gradient(90deg,#b0934a,#6d4b8c);margin:4mm 0 7mm}
.lead{font-size:10pt;color:#6c6b7a;margin-bottom:7mm}.prose{font-size:12pt;line-height:2.35}.prose p{margin-bottom:7mm;text-align:justify}.bismillah{text-align:center;color:#8e702f;margin:6mm 0 10mm;font-size:14pt}
blockquote{margin:10mm 0 0;border-right:3px solid #b0934a;background:#f8f6f0;padding:7mm 8mm;color:#614a7a;font-size:15pt;font-weight:bold;line-height:1.9}
.cover{background:linear-gradient(155deg,#fff 50%,#f4eff8);text-align:center;border-top:5mm solid #322747}.cover main{padding-top:2mm}.cover-authority{font-size:10pt;color:#676075;line-height:1.8}.cover-atom{color:#ad9046;margin:12mm auto 3mm}.cover-title{font-size:35pt;line-height:1.55;margin:3mm 0;color:#332948}.cover-title strong{font-size:39pt;color:#6d4b8c}.cover-year{color:#8e702f;font-size:13pt}.cover-year span{display:block;font-size:10pt;margin-top:1mm}.cover-details{margin:10mm auto 3mm;padding:5mm;border-top:1px solid #dacba8;border-bottom:1px solid #dacba8;width:135mm}.cover-details h2{font-size:20pt}.cover-details p{font-size:11pt;color:#676075}.logo{object-fit:contain;margin:4mm auto;display:block}.formulas{color:#8e7d9e;word-spacing:6mm;font-size:10pt;margin-top:4mm}
.contents{border:1px solid #e5dfed;border-radius:3mm;overflow:hidden}.contents-head{display:flex;justify-content:space-between;background:#332948;color:white;padding:3mm 5mm;font-size:10pt}.contents-row{display:grid;grid-template-columns:9mm 1fr 12mm;gap:3mm;align-items:center;padding:3mm 5mm;border-bottom:1px solid #eeebf2;font-size:10pt;min-height:13mm}.contents-row:last-child{border:0}.contents-row:nth-child(odd){background:#faf8fc}.badge{color:#8e702f;font-weight:bold}.page-number{text-align:center;color:#6d4b8c}
aside{margin-top:7mm;padding:4mm 5mm;background:#f8f6f0;border-right:2px solid #b0934a;color:#686270;font-size:9pt;line-height:1.9}
.criteria{display:flex;flex-direction:column;gap:5mm}.criteria article{display:grid;grid-template-columns:1fr 38mm;align-items:center;gap:6mm;padding:5mm 6mm;min-height:53mm;border:1px solid #e1d9ec;border-right:3px solid #b0934a;border-radius:3mm;background:linear-gradient(100deg,#fff,#faf8fc);break-inside:avoid}.criterion-text h2{margin:1mm 0 3mm}.impact{font-size:10pt;line-height:1.9;color:#6c6b7a}.impact b{color:#8e702f}.criterion-text a{display:inline-block;margin-top:4mm;font-size:9pt;font-weight:bold;text-decoration:none;color:#614a7a;border-bottom:1px solid #b0934a}.criterion-text h2 a.title-link{display:inline;margin:0;font-size:inherit;color:inherit;border:0;text-decoration:none}.qr a{display:block}.qr{text-align:center}.qr svg{display:block;width:34mm;height:34mm;margin:auto}.qr p{font-size:7pt;margin-top:2mm;color:#6c6b7a}
.watermark{text-align:center;color:#d4c6e0;margin-top:14mm}.closing{font-size:11pt;line-height:2.05}.closing p{margin-bottom:5mm}.signature{text-align:center;margin-top:5mm}.signature h2{font-size:14pt}.signature p{font-size:10pt;color:#676075}.signature .logo{height:25mm;margin:3mm auto}.closing+blockquote{font-size:13pt;margin-top:7mm;padding:5mm 7mm}
`;
writeFileSync(`${output}/portfolio.html`, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملف الأداء الوظيفي — ${teacher.name}</title><style>${css}</style></head><body>${markup}</body></html>`);
console.log(`Prepared ${pageCount} A4 pages in ${output}/portfolio.html`);