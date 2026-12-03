'use strict';
/* =========================================================
   Idea management – jádro (načtení exportu POKA a výpočty)
   Logika odpovídá sešitu Idea_Management_Krupka.xlsx.
   ========================================================= */
const PHASES=['done','appr','wait','draft','rej'];
const PHASE_CZ={done:'Zrealizováno',appr:'Schváleno – v realizaci',wait:'Čeká na hodnocení',draft:'Koncept v POKA',rej:'Zamítnuto',excl:'Vyřadit z přehledu'};
const FOCUS=['bozp','quality','energy','muda','scrap','other'];
const FOCUS_KEY={bozp:['zdrav','healthy','safe'],quality:['kvalit','quality'],energy:['energ'],muda:['muda','young'],scrap:['scrap'],other:['jine','other']};
/* ---------- sjednocení hodnot (export POKA může být česky, anglicky i smíšeně) ---------- */
const CAT_EN={'ripe fruit':'ZRALÉ OVOCE','big project':'VELKÝ PROJEKT','diamond':'DIAMANT','non-improver':'NEZLEPŠOVÁK','non-improvement':'NEZLEPŠOVÁK','non improver':'NEZLEPŠOVÁK','non improvement':'NEZLEPŠOVÁK'};
const CAT_CZ={'zrale ovoce':'ZRALÉ OVOCE','velky projekt':'VELKÝ PROJEKT','diamant':'DIAMANT','nezlepsovak':'NEZLEPŠOVÁK'};
function normCat(v){ if(v===null||v===undefined) return null; const t=String(v).replace(/["“”„'‘’]/g,'').trim(); if(!t) return null;
  const k=strip(t); return CAT_CZ[k]||CAT_EN[k]||t; }
const THEME_MAP={'zdrava a bezpecna prace':'Zdravá a bezpečná práce','healthy and safe work':'Zdravá a bezpečná práce','muda':'MUDA','young':'MUDA',
  'kvalita a reklamace':'Kvalita a reklamace','quality & complaints':'Kvalita a reklamace','quality and complaints':'Kvalita a reklamace',
  'energie a ucinnost':'Energie a účinnost','energeticka ucinnost':'Energie a účinnost','energy and efficiency':'Energie a účinnost','energy efficiency':'Energie a účinnost','scrap':'Scrap'};
const normTtz=v=>{const s=strip(v); return s==='approved'?'schvaleno':s==='rejected'?'zamitnuto':s};
const normYes=v=>{const s=strip(v); return s==='yes'?'ano':s==='no'?'ne':s};
const isDraftStatus=v=>{const s=strip(v); return s==='akce probiha'||s==='in progress'};
const CATS=['ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT','NEZLEPŠOVÁK'];
const THEMES=['Zdravá a bezpečná práce','MUDA','Kvalita a reklamace','Energie a účinnost','Scrap'];
const AREA_DEFAULT='Celozávodní / obecné';
const AREAS_KNOWN=['Hot End','Cold End','Balení','Blowing Wool','Recyklace','Sklady a expedice','Laboratoř',AREA_DEFAULT];

const DEFAULTS={
  plant:'KK_Krupka', reportDate:'', charity:0.15, orgMult:1, headcount:150, fx:24.30,
  bases:{'ZRALÉ OVOCE':850,'VELKÝ PROJEKT':2550,'DIAMANT':5100,'NEZLEPŠOVÁK':425},
  scenario:{'ZRALÉ OVOCE':15000,'VELKÝ PROJEKT':60000,'DIAMANT':150000},
  costs:{events:0,hours:0,rate:0,extra:0},
  areaMap:[['KK_100','Hot End'],['KK_110','Hot End'],['KK_120','Hot End'],['KK_130','Hot End'],['KK_140','Hot End'],['KK_200','Cold End'],['KK_210','Cold End'],
    ['KK_220','Cold End'],['KK_250','Balení'],['KK_260','Balení'],['KK_300','Blowing Wool'],['KK_310','Blowing Wool'],['KK_400','Recyklace'],['KK_700','Sklady a expedice'],['Laboratoř','Laboratoř']],
  nameMap:[], kor:[], manual:[]
};

/* ---------- utils ---------- */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strip=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const trim1=s=>String(s??'').replace(/ +/g,' ').trim();
const clean=v=>{if(v===undefined||v===null)return null;if(typeof v==='string'){const t=v.trim();if(t===''||t==='None'||t==='none'||t==='null')return null;return t}return v};
const num=v=>{v=clean(v);if(v===null)return null;if(typeof v==='number')return isFinite(v)?v:null;const t=String(v).replace(/[\s ]/g,'').replace(',','.');const n=parseFloat(t);return isNaN(n)?null:n};
const DAY=864e5;
function dayOf(v){ // -> integer day number (UTC days since epoch)
  v=clean(v); if(v===null)return null;
  if(typeof v==='number') return Math.floor(v)-25569;
  if(v instanceof Date) return Math.floor(Date.UTC(v.getFullYear(),v.getMonth(),v.getDate())/DAY);
  const m=String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return Date.UTC(+m[1],+m[2]-1,+m[3])/DAY;
  const m2=String(v).match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/); if(m2) return Date.UTC(+m2[3],+m2[2]-1,+m2[1])/DAY;
  return null;
}
function timeOf(v){ v=clean(v); if(v===null)return null;
  if(typeof v==='number') return v%1;
  const m=String(v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/); return m?(+m[1]*3600+ +m[2]*60+ +(m[3]||0))/86400:null; }
const dYear=d=>new Date(d*DAY).getUTCFullYear(), dMonth=d=>new Date(d*DAY).getUTCMonth()+1;
const dMake=(y,m,d)=>Date.UTC(y,m-1,d)/DAY;
const monthKey=d=>dYear(d)*100+dMonth(d);
function sumN(a,f){let s=0;for(const x of a){const v=f(x);if(typeof v==='number'&&isFinite(v))s+=v}return s}
const cnt=(a,f)=>a.reduce((s,x)=>s+(f(x)?1:0),0);
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const median=a=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const div=(a,b)=>b?a/b:0;
const titleCase=s=>trim1(s).toLowerCase().split(' ').map(w=>/^(ml|st)\.?$/.test(w)?w.replace(/\.?$/,'.'):w.charAt(0).toUpperCase()+w.slice(1)).join(' ');

/* ---------- column detection ---------- */
const FIELDS=[['id','x','Completion ID'],['date','x','Created Date'],['time','x','Created Time'],['title','x','Title'],['title2','s','(ID 78)'],['author','x','Author'],
['status','x','status'],['loc','x','Location Name'],['plant','x','Location Plant'],['names','s','(ID 501)'],['focus','s','(ID 85)'],['self','s','(ID 97)'],
['ttz','s','(ID 513)'],['cat','s','(ID 496)'],['theme','s','(ID 503)'],['rew1','s','(ID 504)'],['sav','s','(ID 498)'],['rew2','s','(ID 510)'],['resp','s','(ID 507)'],
['done','s','(ID 511)'],['ddate','s','(ID 508)'],['photo','s','(ID 94)'],['co','s','(ID 88)'],['proc','s','(ID 90)'],['jak','s','(ID 92)'],['cost','s','(ID 514)'],['subdate','x','Submitted Date']];
function mapCols(hdr){
  const H=hdr.map(h=>strip(h)), out={};
  for(const [k,t,key] of FIELDS){
    const kk=strip(key); let i=-1;
    if(t==='x') i=H.indexOf(kk); else i=H.findIndex(h=>h.includes(kk));
    out[k]=i;
  }
  return out;
}
const isExportHeader=row=>Array.isArray(row)&&row.some(c=>strip(c)==='completion id');

/* ---------- name normalisation ---------- */
function splitSuffix(s){const tok=trim1(s).split(' ').filter(Boolean);let suf='';const core=[];
  for(const t of tok){const k=strip(t).replace(/\.$/,'');if(k==='ml'||k==='st')suf=' '+k+'.';else core.push(t)}return {core,suf}}
function buildNamer(authors,nameMap){
  const map=new Map(); for(const [a,b] of nameMap||[]) if(clean(a)&&clean(b)) map.set(strip(a),trim1(b));
  const A=[]; const seen=new Set();
  for(const a of authors){ if(!clean(a))continue; const {core,suf}=splitSuffix(a); if(!core.length)continue;
    const disp=core.join(' ')+suf; const k=strip(disp); if(seen.has(k))continue; seen.add(k);
    A.push({disp,full:strip(core.join(' ')),first:strip(core[0]),last:strip(core[core.length-1])}); }
  return function(raw){
    raw=clean(raw); if(raw===null) return {name:'',known:true};
    raw=trim1(String(raw)); const m=map.get(strip(raw)); if(m) return {name:m,known:true};
    const {core,suf}=splitSuffix(raw); if(!core.length) return {name:titleCase(raw),known:false};
    const full=strip(core.join(' '));
    let hit=A.find(a=>a.full===full);
    if(!hit){const last=strip(core[core.length-1]),first=core.length>1?strip(core[0]):null;
      hit=A.find(a=>a.last===last&&(first===null||a.first===first));}
    if(hit) return {name:hit.disp,known:true};
    return {name:titleCase(core.join(' '))+suf,known:false};
  };
}

/* ---------- build idea records ---------- */
const PH_FROM_TEXT=t=>{const s=strip(t);if(!s)return null;
  if(s.startsWith('zrealiz')||s.startsWith('implemented'))return 'done';if(s.startsWith('schval')||s.startsWith('approved'))return 'appr';
  if(s.startsWith('ceka')||s.startsWith('awaiting'))return 'wait';if(s.startsWith('koncept')||s.startsWith('draft'))return 'draft';if(s.startsWith('zamit')||s.startsWith('rejected'))return 'rej';if(s.startsWith('vyrad')||s.startsWith('exclud'))return 'excl';return null};

function buildIdeas(exp,S){
  // exp: {rows:[[...]], hdr:[...]} ; S: settings
  const ideas=[], issues={newNames:new Set(), skippedPlant:0, dup:0, excluded:[]};
  const col=exp?mapCols(exp.hdr):null;
  const authors=[]; if(exp&&col.author>=0) for(const r of exp.rows) authors.push(r[col.author]);
  for(const m of S.manual||[]) if(m.names) authors.push(String(m.names).split(/[,&]/)[0]);
  const namer=buildNamer(authors,S.nameMap);
  const kor=new Map(); for(const k of S.kor||[]) if(clean(k.id)!==null) kor.set(String(k.id).trim(),k);
  const areaMap=new Map(); for(const [a,b] of S.areaMap||[]) if(clean(a)) areaMap.set(strip(a),b);
  const plant=strip(S.plant);
  const recs=[];
  if(exp){ const seen=new Set();
    for(const r of exp.rows){
      const g=k=>col[k]>=0?clean(r[col[k]]):null;
      const id=g('id'); if(id===null) continue;
      const pl=g('plant'); if(pl!==null&&plant&&strip(pl)!==plant){issues.skippedPlant++;continue}
      const key=String(id); if(seen.has(key)){issues.dup++;continue} seen.add(key);
      const o={src:'E'}; for(const [k] of FIELDS) o[k]=g(k); recs.push(o);
    }}
  for(const m of S.manual||[]){ if(clean(m.id)===null) continue; const o={src:'M'}; for(const [k] of FIELDS) o[k]=clean(m[k]); o.zdroj=clean(m.zdroj); o.note=clean(m.note); o.areaM=clean(m.area); recs.push(o); }
  for(const o of recs){
    const id=typeof o.id==='number'?o.id:String(o.id).trim();
    const date=dayOf(o.date); if(date===null) continue;
    const k=kor.get(String(id))||{};
    const rawN=o.names??o.author??'';
    const first=trim1(String(rawN).replace(/&/g,',').split(',')[0]);
    const nm=namer(first); if(first&&!nm.known) issues.newNames.add(first);
    const team=trim1(String(rawN).replace(/&/g,','));
    const nAuth=team?team.split(',').map(s=>s.trim()).filter(Boolean).length||1:1;
    const loc=o.loc?String(o.loc):null;
    let area=clean(k.area)||clean(o.areaM);
    if(!area){ if(!loc) area=AREA_DEFAULT; else area=areaMap.get(strip(loc.slice(0,6)))||areaMap.get(strip(loc))||AREA_DEFAULT; }
    const lm=loc?loc.match(/\|([^|]*)\|/):null; const place=loc?(lm?lm[1]:loc):'—';
    const focusTxt=o.focus?String(o.focus):''; const fs=strip(focusTxt);
    const focus={}; for(const f of FOCUS) focus[f]=FOCUS_KEY[f].some(k=>fs.includes(k));
    const cat=normCat(o.cat);
    let theme=null,coef=null; if(o.theme){const t=String(o.theme);theme=trim1(t.split('(')[0]);theme=THEME_MAP[strip(theme)]||theme;
      const cm=t.match(/\(([\d.,]+)\)/); if(cm) coef=parseFloat(cm[1].replace(',','.'));}
    const rew1raw=num(o.rew1);
    const rew1=num(k.rew1)!==null?num(k.rew1):rew1raw;
    const rew2=num(o.rew2)?num(o.rew2):null;
    let sav; if(num(k.sav)!==null) sav=num(k.sav)||null; else sav=num(o.sav)||null;
    const cost=num(o.cost)||null;
    const resp=o.resp?trim1(String(o.resp)):null, rs=strip(resp);
    const REJW=['zamitnuto','nebude realizovano','rejected','will not be implemented','will not be realized','not implemented'], DONEW=['zrealizovano','implemented','realized','completed'];
    let realizer=null; if(resp&&!REJW.includes(rs)&&!DONEW.includes(rs)){const n2=namer(resp);realizer=n2.known?n2.name:resp;}
    const ttz=normTtz(o.ttz), done=normYes(o.done), ddate=dayOf(o.ddate);
    let phase=PH_FROM_TEXT(k.phase);
    if(phase==='excl'){issues.excluded.push({id,title:clean(o.title)||clean(o.title2)||''});continue}
    if(!phase){
      if(isDraftStatus(o.status)) phase='draft';
      else if(ttz==='zamitnuto'||REJW.includes(rs)) phase='rej';
      else if(done==='ano'||DONEW.includes(rs)||ddate!==null) phase='done';
      else if(ttz==='schvaleno'||cat||rew1raw!==null||realizer) phase='appr';
      else phase='wait';
    }
    const t=timeOf(o.time);
    const base=cat&&S.bases?S.bases[cat]:undefined;
    const model=(cat&&base!==undefined&&base!==null&&base!=='')?base*(coef??1):null;
    ideas.push({
      id, src:o.src, date, year:dYear(date), month:monthKey(date),
      title:clean(o.title)||clean(o.title2)||'(bez názvu – koncept)',
      who:nm.name, whoNew:!!first&&!nm.known, team, nAuth, area, place, focusTxt, focus,
      self:normCat(o.self), cat, theme, coef,
      rew1, rew2, rew:(rew1===null&&rew2===null)?null:(rew1||0)+(rew2||0), sav, cost,
      ttz:o.ttz?String(o.ttz):null, realizer, done:o.done?String(o.done):null, ddate, phase,
      lead:(ddate!==null)?ddate-date:null, photo:!(o.photo===null||['ne','no'].includes(strip(o.photo))),
      wd:((new Date(date*DAY).getUTCDay()+6)%7), time:t, band:t===null?null:(t>=0.25&&t<14/24?0:(t>=14/24&&t<22/24?1:2)),
      source:o.src==='E'?'POKA':(o.zdroj||'manual'), co:clean(o.co), proc:clean(o.proc), jak:clean(o.jak),
      note:[clean(o.note),clean(k.note)].filter(Boolean).join(' '), korr:kor.has(String(id)),
      model, dev:(model!==null&&rew1!==null)?rew1-model:null, sub:dayOf(o.subdate), raw:o
    });
  }
  // report date
  let rep=dayOf(S.reportDate);
  if(rep===null){const subs=ideas.map(i=>i.sub).filter(x=>x!==null);rep=subs.length?Math.max(...subs):(ideas.length?Math.max(...ideas.map(i=>i.date)):Math.floor(Date.now()/DAY));
    // datum exportu z názvu souboru (např. 2026-12-02_poka-export…), pokud je novější
    const fm=exp&&exp.file?String(exp.file).match(/(20\d\d)-(\d\d)-(\d\d)/):null; if(fm){const fd=dMake(+fm[1],+fm[2],+fm[3]); if(fd>rep&&fd<=Math.floor(Date.now()/DAY)+1) rep=fd;}}
  for(const i of ideas){ i.age=(i.phase==='done'||i.phase==='rej')?null:rep-i.date; }
  ideas.sort((a,b)=>a.date-b.date||String(a.id).localeCompare(String(b.id)));
  return {ideas,rep,issues};
}

/* ---------- metrics (same definitions as the workbook) ---------- */
const isAppr=i=>i.phase==='appr'||i.phase==='done';
function metrics(sel,all,rep,S){
  const M={};
  M.total=sel.length; M.drafts=cnt(sel,i=>i.phase==='draft'); M.sent=M.total-M.drafts;
  const subs=new Map(); for(const i of sel){ if(i.who) subs.set(i.who,(subs.get(i.who)||0)+1); }
  M.people=subs.size; M.repShare=div([...subs.values()].filter(v=>v>=2).length,subs.size); M.ipp=div(M.total,M.people);
  M.team=cnt(sel,i=>i.nAuth>1);
  M.appr=cnt(sel,isAppr); M.real=cnt(sel,i=>i.phase==='done'); M.rej=cnt(sel,i=>i.phase==='rej'); M.inImpl=cnt(sel,i=>i.phase==='appr');
  M.evald=M.appr+M.rej; M.apprRate=div(M.appr,M.evald); M.realRate=div(M.real,M.appr);
  M.waiting=cnt(sel,i=>i.phase==='wait'); M.open=M.waiting+M.drafts+M.inImpl;
  M.rew1=sumN(sel,i=>i.rew1); M.rew2=sumN(sel,i=>i.rew2); M.rewards=M.rew1+M.rew2; M.rewarded=cnt(sel,i=>i.rew>0); M.avgRew=div(M.rewards,M.rewarded);
  M.savings=sumN(sel,i=>i.sav); M.savCnt=cnt(sel,i=>i.sav>0); M.savReal=sumN(sel.filter(i=>i.phase==='done'),i=>i.sav);
  const savs=sel.filter(i=>i.sav>0).sort((a,b)=>b.sav-a.sav); M.savMax=savs.length?savs[0].sav:0; M.savTop=savs[0]||null;
  M.costData=sumN(sel,i=>i.cost);
  M.bozpN=cnt(sel,i=>i.focus.bozp); M.bozpShare=div(M.bozpN,M.total); M.photoShare=div(cnt(sel,i=>i.photo),M.total);
  M.bozpAppr=cnt(sel,i=>i.focus.bozp&&isAppr(i)); M.bozpReal=cnt(sel,i=>i.focus.bozp&&i.phase==='done');
  M.bozpRate=div(M.bozpReal,M.bozpAppr); M.nbozpRate=div(M.real-M.bozpReal,M.appr-M.bozpAppr);
  M.manualN=cnt(sel,i=>i.src==='M');
  const ch=S.charity||0; M.gross=div(M.rewards,1-ch); M.chDed=M.gross-M.rewards; M.chFirm=M.chDed*(S.orgMult||0); M.chTot=M.chDed+M.chFirm;
  const c=S.costs||{}; M.costManual=(+c.events||0)+(+c.hours||0)*(+c.rate||0)+(+c.extra||0);
  M.cost=M.rewards+M.chDed+M.chFirm+M.costData+M.costManual;
  M.roi=div(M.savings,M.cost); M.roiEx=div(M.savings-M.savMax,M.cost); M.net=M.savings-M.cost; M.payback=M.savings?M.cost/(M.savings/12):0;
  M.breakeven=div(M.cost,M.appr);
  const leads=sel.filter(i=>i.lead!==null).map(i=>i.lead); M.lead=avg(leads);
  const ages=sel.filter(i=>i.age!==null).map(i=>i.age); M.age=avg(ages); M.old90=ages.filter(a=>a>90).length;
  // independent of selection
  const y=dYear(rep), m=dMonth(rep), d=new Date(rep*DAY).getUTCDate();
  M.ytd=cnt(all,i=>i.date>=dMake(y,1,1)&&i.date<=rep);
  M.ytdPrev=cnt(all,i=>i.date>=dMake(y-1,1,1)&&i.date<=dMake(y-1,m,Math.min(d,new Date(Date.UTC(y-1,m,0)).getUTCDate())));
  M.ytdChg=M.ytdPrev?M.ytd/M.ytdPrev-1:0; M.last90=cnt(all,i=>i.date>rep-90&&i.date<=rep);
  // calibration
  const sc=sel.filter(i=>i.self&&i.cat); const diag=cnt(sc,i=>strip(i.self)===strip(i.cat));
  M.match=div(diag,cnt(sel,i=>i.self&&CATS.includes(i.cat)&&['ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT'].includes(i.self)));
  const dia=sel.filter(i=>i.self==='DIAMANT'&&CATS.includes(i.cat)); M.diam=div(cnt(dia,i=>i.cat==='DIAMANT'),dia.length);
  M.noRealizer=cnt(sel,i=>i.phase==='appr'&&!i.realizer);
  return M;
}
function groupBy(a,f){const m=new Map();for(const x of a){const k=f(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m}
function people(sel,all){
  const m=groupBy(sel.filter(i=>i.who),i=>i.who); const out=[];
  for(const [who,a] of m){ const ar=groupBy(a,i=>i.area); let best=null,bn=0; for(const [k,v] of ar) if(v.length>bn){bn=v.length;best=k}
    out.push({who,n:a.length,team:cnt(a,i=>i.nAuth>1),appr:cnt(a,isAppr),real:cnt(a,i=>i.phase==='done'),rew:sumN(a,i=>i.rew),
      first:Math.min(...a.map(i=>i.date)),last:Math.max(...a.map(i=>i.date)),area:best,total:cnt(all,i=>i.who===who)}); }
  // pořadí podle kumulované odměny (výše odměn = kvalita nápadů), při shodě podle počtu nápadů
  out.sort((a,b)=>b.rew-a.rew||b.n-a.n||a.first-b.first||a.who.localeCompare(b.who,'cs')); // při shodě rozhoduje dřívější první nápad (stejně v excelovém přehledu)
  let rank=0,prev=null; out.forEach((p,i)=>{const k=p.rew+'|'+p.n;if(k!==prev){rank=i+1;prev=k}p.rank=rank;p.avg=p.n?p.rew/p.n:0});
  return out;
}
// úroveň zlepšovatele podle kumulované odměny (Kč) – drží stejné pořadí jako žebříček
const LVL_T={p:25000,g:10000,s:4000};
const level=rew=>rew>=LVL_T.p?'p':rew>=LVL_T.g?'g':rew>=LVL_T.s?'s':rew>0?'b':'n';
function realizers(sel){
  const m=new Map();
  for(const i of sel){ if(!i.realizer)continue; for(const r of String(i.realizer).split(',').map(s=>s.trim()).filter(Boolean)){
    const o=m.get(r)||{who:r,n:0,done:0,open:0}; o.n++; if(i.phase==='done')o.done++; if(i.phase==='appr')o.open++; m.set(r,o);} }
  return [...m.values()].sort((a,b)=>b.n-a.n||a.who.localeCompare(b.who,'cs'));
}
function yearStats(all,years){
  return years.map(y=>{const a=all.filter(i=>i.year===y); const whoY=new Set(a.map(i=>i.who).filter(Boolean));
    const firstYear=new Map(); for(const i of all){ if(!i.who)continue; const f=firstYear.get(i.who); if(f===undefined||i.date<f)firstYear.set(i.who,i.date); }
    const newP=[...firstYear.values()].filter(d=>dYear(d)===y).length;
    const rew=sumN(a,i=>i.rew),rc=cnt(a,i=>i.rew>0);
    return {y,n:a.length,people:whoY.size,newP,appr:cnt(a,isAppr),real:cnt(a,i=>i.phase==='done'),rew,avgRew:div(rew,rc)}});
}
function bench(all,rep,S){
  const y=dYear(rep), AF=365/(rep-dMake(y,1,1)+1), hc=+S.headcount||1, fx=+S.fx||1;
  const f=(yy,ann)=>{const a=all.filter(i=>i.year===yy);const whoY=new Set(a.map(i=>i.who).filter(Boolean));
    const appr=cnt(a,isAppr),ev=appr+cnt(a,i=>i.phase==='rej'),sent=a.length-cnt(a,i=>i.phase==='draft');
    const leads=a.filter(i=>i.lead!==null).map(i=>i.lead);const savs=a.filter(i=>i.sav>0).map(i=>i.sav);const sv=sumN(a,i=>i.sav);
    const rw=sumN(a,i=>i.rew),rc=cnt(a,i=>i.rew>0);
    return {ideas:a.length/hc*1000*(ann?AF:1),part:whoY.size/hc,pos:div(appr,ev),conf:div(cnt(a,i=>i.phase==='done'),sent),lead:avg(leads),
      ben:sv/hc/fx,benEx:(sv-(savs.length?Math.max(...savs):0))/hc/fx,rew:div(rw,rc)/fx}};
  const allSav=all.filter(i=>i.sav>0).map(i=>i.sav);
  const prev=f(y-1,false),cur=f(y,true); prev.med=cur.med=median(allSav)/fx;
  return {y,AF,prev,cur};
}
