/** Export a self-contained snapshot; portfolio.ts remains the source of content. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRef } from 'react';
import { OriginalLibrary } from '../src/components/portfolio/OriginalLibrary';
import { criteria, teacher, introduction, conclusion } from '../src/data/portfolio';
import plate from '../src/assets/library-plate.png.asset.json';
import cutout from '../src/assets/teacher-library-cutout.png.asset.json';

const media = process.argv[2] ?? '/tmp/independent-library/media';
const out = process.argv[3] ?? '/tmp/independent-library/مكتبة-الأثر-التفاعلية.html';
const embed = (name: string, type: string) => `data:${type};base64,${readFileSync(`${media}/${name}`).toString('base64')}`;
const imagePlate = embed('library-plate.png','image/png');
const imageTeacher = embed('teacher-library-cutout.png','image/png');
const render = (page: number) => renderToStaticMarkup(<OriginalLibrary page={page} opening={null} motion={false} selectedRef={createRef<HTMLButtonElement>()} onVisit={() => {}} onOpen={() => {}} onClose={() => {}} />)
 .replaceAll(plate.url,imagePlate).replaceAll(cutout.url,imageTeacher);
// React may emit image preload hints; only the section belongs in the document.
const initial = render(0).slice(render(0).indexOf('<section'));
const cards = criteria.map((_,i) => { const html = render(i+2); return html.slice(html.lastIndexOf('<div class="original-card"'), html.lastIndexOf('</section>')); });
const cssFile = readFileSync('src/styles.css','utf8');
const css = cssFile.slice(cssFile.indexOf('/* Preserve the uploaded composition'),cssFile.length);
const payload = JSON.stringify({criteria,cards,voices:criteria.map(c=>embed(`teacher-measure-${c.number}.mp3`,'audio/mpeg')),chime:embed('envelope-bell-whisper.mp3','audio/mpeg'),introduction,conclusion}).replaceAll('<','\\u003c');
const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مكتبة الأثر — ${teacher.shortName}</title><style>
:root{--envelope-gold:#d4ac65;--book-paper:#fffdf8;--book-ink:#624676}*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#f7effb;color:#624676;font-family:Tahoma,Arial,sans-serif}main{max-width:792px;margin:auto;padding:12px}h1{font-size:20px;margin:8px 0}header{text-align:center}button,a{touch-action:manipulation}button{font:inherit;cursor:pointer;border:0}button:focus-visible,a:focus-visible{outline:3px solid #8753a4;outline-offset:3px}.controls{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:12px 0}.controls button{background:#fff9ff;color:#624676;border:1px solid #dcc6ed;border-radius:20px;padding:9px 12px;font-size:12px}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.hint{text-align:center;font-size:13px;line-height:1.8}dialog{max-width:620px;width:90%;border:2px solid #d7b7ec;border-radius:18px;color:#624676;padding:24px;line-height:1.9}dialog::backdrop{background:#62467666}dialog button{padding:10px;border-radius:15px}.original-book{padding:0}.motion-paused .original-card{animation:none}.motion-paused .original-teacher{transition:none}.motion-paused .original-teacher img{animation:none}.status{min-height:1.5em;text-align:center;font-size:12px}.footer{text-align:center;font-size:12px}
${css}
</style></head><body><main><header><h1>مكتبة الأثر — ${teacher.shortName}</h1><span>${teacher.year}</span></header><div class="controls"><button id="voice">كتم صوت المعلمة</button><button id="chime">كتم النغمة</button><button id="motion">إيقاف الحركة</button></div>${initial}<div class="controls" id="reader" hidden><button id="previous">السابق</button><button id="close">العودة إلى الكتب</button><button id="replay">إعادة سماع قياس الأثر</button><button id="next">التالي</button></div><p class="hint" id="explanation">اضغطي على كتاب المعيار لفتحه وعرض باركود الشواهد.</p><p class="status" id="status" role="status"></p><div class="controls"><button id="intro">مقدمة الملف</button><button id="conclusion">الخاتمة</button></div><p class="footer">${teacher.authority.join(' · ')}<br>${teacher.shortName} · ${teacher.yearGregorian}</p><dialog id="text-dialog"><h2 id="dialog-title"></h2><div id="dialog-body"></div><button id="dialog-close">العودة إلى الكتب</button></dialog></main><script>
const data=${payload};
const library=document.querySelector('.original-library'),teacherEl=document.querySelector('.original-teacher'),teacherImg=teacherEl.querySelector('img'),books=[...document.querySelectorAll('.original-book')];
const positions=[[520,639,181,126],[292,639,190,126],[70,639,187,126],[524,788,183,136],[291,788,190,136],[56,788,202,136],[516,946,190,142],[286,946,193,142],[45,946,208,142],[404,1120,232,145],[158,1120,232,145]];
let current=-1,busy=false,voiceOn=true,chimeOn=true,motionOn=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const voice=new Audio(),bell=new Audio(data.chime);voice.volume=.65;bell.volume=.13;
const el=id=>document.getElementById(id);
function speak(i){voice.pause();if(!voiceOn)return;voice.src=data.voices[i];voice.play().catch(()=>{el('status').textContent='اضغطي «إعادة سماع قياس الأثر» لتشغيل الصوت.'});}
function clear(){library.querySelector('.original-card')?.remove();books.forEach(b=>b.classList.remove('original-book-open','original-book-opening'));}
function home(){teacherEl.className='original-teacher';teacherEl.style.left='0%';teacherEl.style.top=(247.3/1365*100)+'%';}
function show(i){clear();current=i;books[i].classList.add('original-book-open');library.insertAdjacentHTML('beforeend',data.cards[i]);library.querySelector('.original-card-close').onclick=close;el('reader').hidden=false;el('previous').disabled=i===0;el('next').disabled=i===10;el('explanation').textContent=data.criteria[i].title+' — '+data.criteria[i].measure;home();speak(i);}
function close(){if(busy)return;clear();voice.pause();current=-1;el('reader').hidden=true;el('explanation').textContent='اضغطي على كتاب المعيار لفتحه وعرض باركود الشواهد.';}
function open(i){if(busy)return;voice.pause();el('status').textContent='';if(chimeOn){bell.currentTime=0;bell.play().catch(()=>{});}if(!motionOn){show(i);return;}busy=true;clear();const [x,y,w,h]=positions[i],tipX=x+w/2,tipY=y+8,mirror=tipX<250;
teacherEl.className='original-teacher original-teacher-tapping'+(mirror?' original-teacher-mirrored':'');teacherEl.style.left=((mirror?tipX-(240-218.7):tipX-218.7)/768*100)+'%';teacherEl.style.top=((tipY-58.7)/1365*100)+'%';teacherImg.style.animation='none';void teacherImg.offsetWidth;teacherImg.style.animation='';
books[i].classList.add('original-book-opening');const cover=document.createElement('span');cover.className='original-cover';cover.setAttribute('aria-hidden','true');const pic=document.createElement('img');pic.src=library.querySelector(':scope > img').src;pic.alt='';Object.assign(pic.style,{width:(768/w*100)+'%',left:(-x/w*100)+'%',top:(-y/h*100)+'%'});cover.append(pic);books[i].append(cover);
setTimeout(()=>{cover.remove();busy=false;show(i)},650);}
books.forEach((b,i)=>{b.onclick=()=>open(i);b.onfocus=()=>{el('explanation').textContent=data.criteria[i].title+' — '+data.criteria[i].measure;}});
el('close').onclick=close;el('previous').onclick=()=>current>0&&open(current-1);el('next').onclick=()=>current<10&&open(current+1);el('replay').onclick=()=>current>=0&&speak(current);
el('voice').onclick=()=>{voiceOn=!voiceOn;voice.pause();el('voice').textContent=voiceOn?'كتم صوت المعلمة':'تشغيل صوت المعلمة';};el('chime').onclick=()=>{chimeOn=!chimeOn;bell.pause();el('chime').textContent=chimeOn?'كتم النغمة':'تشغيل النغمة';};function updateMotion(){library.classList.toggle('motion-paused',!motionOn);el('motion').textContent=motionOn?'إيقاف الحركة':'تشغيل الحركة';}el('motion').onclick=()=>{motionOn=!motionOn;updateMotion();};updateMotion();
for(const [id,title] of [['intro','المقدمة'],['conclusion','الخاتمة']])el(id).onclick=()=>{voice.pause();el('dialog-title').textContent=title;el('dialog-body').replaceChildren(...data[id==='intro'?'introduction':'conclusion'].map(text=>{const p=document.createElement('p');p.textContent=text;return p}));el('text-dialog').showModal();};el('dialog-close').onclick=()=>el('text-dialog').close();
</script></body></html>`;
mkdirSync(out.slice(0,out.lastIndexOf('/')),{recursive:true});writeFileSync(out,html);
console.log(`Exported ${out}: ${Buffer.byteLength(html)} bytes, 11 embedded QR cards and narration recordings.`);
