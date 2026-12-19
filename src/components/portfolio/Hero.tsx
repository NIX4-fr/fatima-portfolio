import { Atom, BookOpen, CalendarDays, ChevronDown, Download, School, User } from "lucide-react";

import logo from "@/assets/logo.png.asset.json";
import { formulas, teacher } from "@/data/portfolio";

import { Waves } from "./Waves";

const details = [
  { icon: User, label: "الاسم", value: teacher.name, wide: true },
  { icon: Atom, label: "التخصص", value: teacher.specialty, wide: false },
  { icon: CalendarDays, label: "العام الدراسي", value: teacher.year, wide: false },
  { icon: School, label: "جهة العمل", value: teacher.workplace, wide: false },
  { icon: BookOpen, label: "المسمى الوظيفي", value: teacher.jobTitle, wide: false },
];

const formulaStyles = [
  "top-[15%] left-[5%] text-cyan",
  "top-[44%] right-[4%] text-magenta [animation-delay:-2.5s]",
  "top-[70%] left-[8%] text-gold [animation-delay:-4.5s]",
];

export function Hero() {
  return (
    <section id="cover" className="relative isolate flex min-h-svh flex-col overflow-hidden">
      {formulas.map((formula, index) => (
        <span
          key={formula}
          aria-hidden="true"
          dir="ltr"
          className={`float-soft pointer-events-none absolute -z-10 font-serif text-2xl italic opacity-40 sm:text-4xl ${formulaStyles[index] ?? ""}`}
        >
          {formula}
        </span>
      ))}

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-6 pt-24 text-center sm:px-8">
        <img
          src={logo.url}
          alt={`شعار ${teacher.shortName}`}
          fetchPriority="high"
          className="rise-in h-28 w-auto object-contain sm:h-36"
        />
        <p className="rise-in mt-5 text-sm text-muted-foreground sm:text-base" style={{ animationDelay: "80ms" }}>
          {teacher.authority.join(" · ")}
        </p>

        <h1 className="rise-in mt-6 font-display font-extrabold leading-[1.15]" style={{ animationDelay: "160ms" }}>
          <span className="block text-3xl text-foreground/90 sm:text-4xl">ملف</span>
          <span className="text-spectrum spectrum-shift block pb-3 text-6xl sm:text-8xl">الأداء الوظيفي</span>
        </h1>

        <div
          className="rise-in mt-3 flex items-center gap-3 text-base font-medium text-gold sm:text-lg"
          style={{ animationDelay: "240ms" }}
        >
          <span>{teacher.year}</span>
          <span aria-hidden="true" className="bg-spectrum h-2 w-2 rounded-full" />
          <span dir="ltr">{teacher.yearGregorian}</span>
        </div>

        <dl
          className="rise-in mt-8 grid w-full max-w-2xl grid-cols-2 gap-3 text-right"
          style={{ animationDelay: "320ms" }}
        >
          {details.map(({ icon: Icon, label, value, wide }) => (
            <div
              key={label}
              className={`glass grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-3 transition-transform duration-300 hover:-translate-y-1 sm:p-4 ${wide ? "col-span-2" : ""}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-cyan">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-bold sm:text-lg">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <a
          href="#criteria"
          className="rise-in bg-cta shadow-glow mt-9 inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-bold text-primary-foreground transition-transform hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          style={{ animationDelay: "400ms" }}
        >
          ادخلي إلى ذرّة المعايير
          <ChevronDown className="h-5 w-5 animate-bounce" aria-hidden="true" />
        </a>
        <a
          href="/downloads/portfolio-fatima.pdf"
          download="ملف الأداء الوظيفي - فاطمة سعيد الزهراني.pdf"
          className="glass mt-4 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-gold transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
          تنزيل ملف الأداء PDF
        </a>
        <p className="mt-2 text-xs text-muted-foreground">نسخة أنيقة بمقاس A4 · للطباعة والمشاركة · مع باركودات الشواهد</p>
      </div>

      <Waves />
    </section>
  );
}
