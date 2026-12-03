/* =========================================================
   Export kompletního excelového přehledu (sešit s dashboardem)
   Šablona sešitu je vložena v aplikaci bez dat. Aplikace do ní zapíše export POKA
   (hodnoty sjednocené do češtiny, aby fungovaly vzorce sešitu), doplňkové nápady,
   korekce, číselníky a parametry. Excel při otevření vše přepočítá.
   ========================================================= */
const FOCUS_CZ={'healthy and safe work':'Zdravá a bezpečná práce','quality and complaints':'Kvalita a reklamace','quality & complaints':'Kvalita a reklamace',
  'energy and efficiency':'Energie a účinnost','young':'MUDA','muda':'MUDA','scrap':'scrap','other':'Jiné'};
const RESP_CZ={'rejected':'ZAMÍTNUTO','will not be implemented':'nebude realizováno','will not be realized':'nebude realizováno','not implemented':'nebude realizováno','implemented':'ZREALIZOVÁNO','realized':'ZREALIZOVÁNO','completed':'ZREALIZOVÁNO'};
function wbNormRow(r,col){
  const o=r.slice(); const g=k=>col[k]>=0?o[col[k]]:null; const sv=(k,v)=>{if(col[k]>=0)o[col[k]]=v};
  const s=v=>strip(v);
  if(s(g('status'))==='in progress')sv('status','Akce probíhá'); else if(s(g('status'))==='completed')sv('status','Dokončeno');
  const tz=normTtz(g('ttz')); if(tz==='schvaleno')sv('ttz','SCHVÁLENO'); else if(tz==='zamitnuto')sv('ttz','ZAMÍTNUTO');
  const dn=normYes(g('done')); if(s(g('done'))==='yes')sv('done','ANO'); else if(s(g('done'))==='no')sv('done','NE'); void dn;
  for(const k of ['cat','self']){const v=clean(g(k)); if(v!==null){const c=normCat(v); if(c&&CATS.includes(c))sv(k,c);}}
  const th=clean(g('theme')); if(th!==null){const t0=String(th),nm=trim1(t0.split('(')[0]),cz=THEME_MAP[strip(nm)]; if(cz){const m=t0.match(/\(.*\)/);sv('theme',cz+(m?' '+m[0]:''));}}
  const fo=clean(g('focus')); if(fo!==null) sv('focus',String(fo).split(',').map(x=>{const k=strip(x);return FOCUS_CZ[k]||THEME_MAP[k]||x.trim()}).join(', '));
  const rp=clean(g('resp')); if(rp!==null&&RESP_CZ[strip(rp)]) sv('resp',RESP_CZ[strip(rp)]);
  return o;
}
async function exportWorkbook(){
  if(typeof WBTPL==='undefined'||typeof fflate==='undefined'){toast('Šablona sešitu není k dispozici');return}
  toast(t('generating'));
  const meta=WBMETA, S=st.S, D=st.data;
  const files=fflate.unzipSync(Uint8Array.from(atob(WBTPL),c=>c.charCodeAt(0)));
  const dec=new TextDecoder(),enc=new TextEncoder();
  const P=n=>meta.sheets[n], get=n=>dec.decode(files[P(n)]), set=(n,x)=>{files[P(n)]=enc.encode(x)};
  const xe=v=>String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const cell=(ref,v,sty)=>{const a=sty?` s="${sty}"`:'';
    if(v===null||v===undefined||v==='')return sty?`<c r="${ref}"${a}/>`:'';
    if(typeof v==='number')return isFinite(v)?`<c r="${ref}"${a}><v>${v}</v></c>`:'';
    if(typeof v==='boolean')return `<c r="${ref}"${a} t="b"><v>${v?1:0}</v></c>`;
    return `<c r="${ref}"${a} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`};
  const addRows=(x,rows)=>x.includes('</sheetData>')?x.replace('</sheetData>',rows+'</sheetData>'):x.replace('<sheetData/>','<sheetData>'+rows+'</sheetData>');
  const setCell=(x,ref,v)=>{const re=new RegExp(`<c r="${ref}"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`);const m=x.match(re);
    if(!m){console.warn('wb: chybí buňka',ref);return x}
    const sm=m[1].match(/\ss="(\d+)"/);const c=cell(ref,v,sm?sm[1]:null)||`<c r="${ref}"/>`;return x.replace(re,c)};
  const ser=d=>d===null||d===undefined?null:d+25569;
  const excl=new Set((S.kor||[]).filter(k=>PH_FROM_TEXT(k.phase)==='excl').map(k=>String(k.id).trim()));

  // 1) Export POKA
  if(st.exp&&st.exp.hdr){
    const col=mapCols(st.exp.hdr), tH=meta.exportHeader||[];
    const hdr=st.exp.hdr.map(h=>{const m=String(h).match(/\(ID \d+\)/);if(m){const t2=tH.find(x=>x.includes(m[0]));if(t2)return t2}return h});
    let x=get('Export POKA'); x=x.replace(/<row r="1"[^>]*?(?:\/>|>[\s\S]*?<\/row>)/,'');
    let rows=`<row r="1">${hdr.map((h,j)=>cell(colL(j)+1,h)).join('')}</row>`, n=1;
    for(const r of st.exp.rows){ if(!r||col.id<0||clean(r[col.id])===null)continue; if(excl.has(String(r[col.id]).trim()))continue;
      n++; const o=wbNormRow(r,col); rows+=`<row r="${n}">${o.map((v,j)=>cell(colL(j)+n,v===null?null:v)).join('')}</row>`; }
    x=addRows(x,rows).replace(/<dimension ref="[^"]*"\/>/,`<dimension ref="A1:${colL(Math.max(hdr.length,1)-1)}${n}"/>`);
    set('Export POKA',x);
  }
  // 2) Doplňkové nápady (řádek 5+)
  { const ST=meta.styles['Doplňkové nápady']||{}; const K=['id','date','time','title','names','loc','focus','self','ttz','cat','theme','rew1','sav','rew2','resp','done','ddate','photo','co','proc','jak','cost','zdroj','note'];
    const NUM=new Set(['rew1','sav','rew2','cost']); let rows='',r=4;
    for(const m of S.manual||[]){ if(clean(m.id)===null||excl.has(String(m.id).trim()))continue; r++;
      rows+=`<row r="${r}">`+K.map((k,j)=>{const L=colL(j);let v=clean(m[k]);
        if(k==='date'||k==='ddate')v=ser(dayOf(v)); else if(k==='time'){const tt=timeOf(v);v=tt===null?null:tt} else if(NUM.has(k))v=num(v);
        return cell(L+r,v,k==='ddate'?(ST.B||ST.Q):(NUM.has(k)?(ST.L||ST[L]):ST[L]))}).join('')+'</row>'; }
    set('Doplňkové nápady',addRows(get('Doplňkové nápady'),rows)); }
  // 3) Korekce
  { const ST=meta.styles['Korekce']||{}; let rows='',r=4;
    for(const k of S.kor||[]){ if(clean(k.id)===null)continue; const ph=PH_FROM_TEXT(k.phase); if(ph==='excl')continue; r++;
      const idv=/^\d+$/.test(String(k.id).trim())?+k.id:String(k.id).trim();
      const vals=[idv,ph?PHASE_CZ[ph]:null,clean(k.area),num(k.rew1),num(k.sav),clean(k.note)];
      rows+=`<row r="${r}">`+vals.map((v,j)=>cell(colL(j)+r,v,ST[colL(j)])).join('')+'</row>'; }
    set('Korekce',addRows(get('Korekce'),rows)); }
  // 4) Číselníky
  { const ST=meta.styles['Číselníky']||{}; const nm=(S.nameMap||[]).filter(p=>clean(p[0])&&clean(p[1])), am=(S.areaMap||[]).filter(p=>clean(p[0])&&clean(p[1]));
    const note='Lokace bez kódu = Celozávodní / obecné. Klíč je prvních 6 znaků lokace (KK_xxx) nebo celý název.';
    const N=Math.max(nm.length,am.length+1); let rows='';
    for(let i=0;i<N;i++){const r=5+i; const a=nm[i]||[null,null]; const b=i<am.length?am[i]:(i===am.length?[note,null]:[null,null]);
      rows+=`<row r="${r}">${cell('A'+r,a[0],ST.A)}${cell('B'+r,a[1],ST.B)}${cell('D'+r,b[0],ST.D)}${cell('E'+r,b[1],ST.E)}</row>`;}
    set('Číselníky',addRows(get('Číselníky'),rows)); }
  // 5) parametry
  { let x=get('Metodika'); x=setCell(x,'C6',+S.charity||0); x=setCell(x,'C7',+S.orgMult||0); x=setCell(x,'C8',ser(D.rep)); x=setCell(x,'C9',String(S.plant||'')); set('Metodika',x);
    x=get('Benchmark'); x=setCell(x,'C6',+S.headcount||0); x=setCell(x,'C7',+S.fx||0); set('Benchmark',x);
    const c=S.costs||{}; x=get('Návratnost'); x=setCell(x,'C12',+c.events||0); x=setCell(x,'C13',+c.hours||0); x=setCell(x,'C14',+c.rate||0); x=setCell(x,'C15',+c.extra||0);
    ['ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT'].forEach((k,i)=>{x=setCell(x,'D'+(43+i),+(S.scenario||{})[k]||0)});
    CATS.forEach((k,i)=>{x=setCell(x,'C'+(62+i),+(S.bases||{})[k]||0)}); set('Návratnost',x);
    x=get('Dashboard'); x=setCell(x,'Q2',st.year==='all'?'Vše':String(st.year)); x=setCell(x,'Q3',st.lang==='en'?'EN':'CZ'); set('Dashboard',x); }
  const out=fflate.zipSync(files,{level:6});
  download(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`Idea_Management_${iso(D.rep)}.xlsx`);
  toast(t('wbDone'));
}
