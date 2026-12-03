/* =========================================================
   Idea management – uživatelské rozhraní
   ========================================================= */
const LS_SET='idea-mgmt-settings-v1', LS_PREF='idea-mgmt-prefs-v1';
const st={S:null,exp:null,data:null,year:null,lang:'cs',view:'ov',demo:false,charts:[],acF:{ph:'',area:'',real:'',old:false,q:''},idF:{ph:'',area:'',q:''},peQ:''};
const t=k=>{const v=T[st.lang][k];return v===undefined?(T.cs[k]??k):v};
const loc=()=>st.lang==='en'?'en-GB':'cs-CZ';
const fN=(n,d=0)=>(n===null||n===undefined||isNaN(n))?'–':new Intl.NumberFormat(loc(),{minimumFractionDigits:d,maximumFractionDigits:d}).format(n);
const fP=x=>(x===null||isNaN(x))?'–':new Intl.NumberFormat(loc(),{style:'percent',maximumFractionDigits:0}).format(x);
const fX=x=>fN(x,1)+'×';
const fx=()=>+st.S.fx||1;
const cur=()=>st.lang==='en'?'€':'Kč';
const fM=(czk,d=0)=>(czk===null||czk===undefined||isNaN(czk))?'–':fN(st.lang==='en'?czk/fx():czk,d)+' '+cur();
const fE=v=>(v===null||isNaN(v))?'–':fN(v)+' €';
const fD=d=>{if(d===null||d===undefined)return '–';const x=new Date(d*DAY);return st.lang==='en'?`${x.getUTCDate()} ${T.en.mon[x.getUTCMonth()]} ${x.getUTCFullYear()}`:`${x.getUTCDate()}. ${x.getUTCMonth()+1}. ${x.getUTCFullYear()}`};
const aL=a=>st.lang==='en'?(AREA_EN[a]||a):a;
const phL=p=>t('ph')[p];
const pill=p=>`<span class="pill ph-${p}">${esc(phL(p))}</span>`;
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();

/* ---------- storage ---------- */
function loadSettings(){let s={};try{s=JSON.parse(localStorage.getItem(LS_SET)||'{}')}catch(e){}return Object.assign(structuredClone(DEFAULTS),s)}
function saveSettings(){if(st.demo)return;try{localStorage.setItem(LS_SET,JSON.stringify(st.S))}catch(e){}}
function savePrefs(){try{localStorage.setItem(LS_PREF,JSON.stringify({lang:st.lang,view:st.view,year:st.year,theme:document.documentElement.dataset.theme||''}))}catch(e){}}
function loadPrefs(){try{return JSON.parse(localStorage.getItem(LS_PREF)||'{}')}catch(e){return {}}}
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('idea-mgmt',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function idbSet(k,v){try{const db=await idb();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');v===undefined?tx.objectStore('kv').delete(k):tx.objectStore('kv').put(v,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}catch(e){}}
async function idbGet(k){try{const db=await idb();return await new Promise((res,rej)=>{const r=db.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){return undefined}}

/* ---------- toast & banner ---------- */
let toastT; function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,3600)}
function banner(){const b=$('#banner');const nn=st.data?st.data.issues.newNames.size:0;
  if(st.demo){b.innerHTML=t('demoBanner');b.hidden=false}
  else if(nn){b.innerHTML=`<span>${t('newNames')(nn)}</span><button type="button" class="chip" data-go="st">${t('goSettings')}</button>`;b.hidden=false}
  else b.hidden=true;}

/* ---------- recompute ---------- */
function recompute(){
  st.data=buildIdeas(st.exp,st.S);
  const years=[...new Set(st.data.ideas.map(i=>i.year))].sort((a,b)=>b-a);
  const repY=dYear(st.data.rep); if(!years.includes(repY)) years.unshift(repY);
  if(st.year!=='all'&&!years.includes(+st.year)) st.year=repY;
  const ys=$('#yearSel'); ys.innerHTML=`<option value="all">${t('all')}</option>`+years.map(y=>`<option value="${y}">${y}</option>`).join('');
  ys.value=String(st.year); st.years=years;
  render();
}
const selIdeas=()=>st.year==='all'?st.data.ideas:st.data.ideas.filter(i=>i.year===+st.year);
const scopeTxt=()=>st.year==='all'?t('scopeAll'):t('scopeYear')(st.year);

/* ---------- charts ---------- */
function killCharts(){for(const c of st.charts)try{c.destroy()}catch(e){} st.charts=[]}
const valLabels={id:'vl',afterDatasetsDraw(ch,args,opt){if(!opt||!opt.on)return;const {ctx}=ch;ctx.save();ctx.font=`700 12px ${css('--font')||'sans-serif'}`;ctx.fillStyle=opt.color||css('--ink');
  ch.data.datasets.forEach((ds,di)=>{const m=ch.getDatasetMeta(di);if(m.hidden||m.type==='line')return;m.data.forEach((el,i)=>{const v=ds.data[i];if(!v)return;const txt=opt.fmt?opt.fmt(v):fN(v);
    if(ch.options.indexAxis==='y'){ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(txt,el.x+5,el.y)}else{ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(txt,el.x,el.y-3)}})});ctx.restore()}};
Chart.register(valLabels);
function chartBase(){Chart.defaults.font.family=css('--font')||'sans-serif';Chart.defaults.color=css('--ink2');Chart.defaults.borderColor=css('--line');Chart.defaults.animation.duration=500;Chart.defaults.maintainAspectRatio=false}
function mk(id,cfg){const el=document.getElementById(id);if(!el)return;const c=new Chart(el,cfg);st.charts.push(c);return c}
const C={cy:'#0099DE',bl:'#003778',lg:'#87C15F',or:'#F06E00',ye:'#FFD25C',gr:'#CFD7D9',dg:'#004B46',c60:'#66C2EB',c40:'#99D6F2'};
const blk=()=>document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
const BL=()=>blk()?'#8FCBF0':C.bl;
function hbar(labels,data,colors,fmt){return {type:'bar',data:{labels,datasets:[{data,backgroundColor:colors,borderRadius:5,barPercentage:.78}]},
  options:{indexAxis:'y',plugins:{legend:{display:false},vl:{on:true,fmt}},scales:{x:{display:false,grace:'18%'},y:{grid:{display:false},ticks:{autoSkip:false}}}}}}
function cfgMonthly(){const all=st.data.ideas;if(!all.length)return null;const rep=st.data.rep;
  const start=Math.min(...all.map(i=>i.date));let y=dYear(start),m=dMonth(start);const ey=dYear(rep),em=dMonth(rep);const labels=[],sel=[],oth=[],cum=[];let c=0;
  while(y<ey||(y===ey&&m<=em)){const k=y*100+m;const n=cnt(all,i=>i.month===k);c+=n;labels.push(`${t('mon')[m-1]} ${String(y).slice(2)}`);
    const s=st.year==='all'||y===+st.year;sel.push(s?n:0);oth.push(s?0:n);cum.push(c);m++;if(m>12){m=1;y++}}
  return {type:'bar',data:{labels,datasets:[{label:t('lgSel'),data:sel,backgroundColor:C.cy,stack:'s',borderRadius:3,order:2},{label:t('lgOther'),data:oth,backgroundColor:blk()?'#2B4865':'#DDE2E5',stack:'s',borderRadius:3,order:2},
    {label:t('lgCum'),type:'line',data:cum,borderColor:C.or,backgroundColor:C.or,yAxisID:'y2',tension:.35,pointRadius:0,borderWidth:2.5,order:1}]},
    options:{plugins:{legend:{position:'bottom',labels:{boxWidth:12}}},scales:{x:{stacked:true,grid:{display:false},ticks:{maxRotation:0,autoSkipPadding:8}},y:{stacked:true,beginAtZero:true,ticks:{precision:0}},y2:{position:'right',beginAtZero:true,grid:{display:false}}}}}}
function cfgYears(){const ys=[...st.years].sort((a,b)=>a-b).slice(-4);const s=yearStats(st.data.ideas,ys);
  return {type:'bar',data:{labels:ys.map(String),datasets:[{label:t('lgIdeas'),data:s.map(x=>x.n),backgroundColor:BL(),borderRadius:5},{label:t('lgPeople'),data:s.map(x=>x.people),backgroundColor:C.lg,borderRadius:5}]},
    options:{plugins:{legend:{position:'bottom',labels:{boxWidth:12}},vl:{on:true}},scales:{y:{display:false,grace:'15%'},x:{grid:{display:false}}}}}}
function cfgDough(labels,data,colors){return {type:'doughnut',data:{labels,datasets:[{data,backgroundColor:colors,borderColor:css('--surface'),borderWidth:2}]},
  options:{cutout:'58%',plugins:{legend:{position:'right',labels:{boxWidth:12,padding:10,generateLabels:ch=>{const d=ch.data;return d.labels.map((l,i)=>({text:`${l}  ${fN(d.datasets[0].data[i])}`,fillStyle:d.datasets[0].backgroundColor[i],strokeStyle:'transparent',index:i,fontColor:css('--ink2')}))}}}}}}}
function cfgPhase(M){return cfgDough(PHASES.map(phL),[M.real,M.inImpl,M.waiting,M.drafts,M.rej],[C.lg,C.cy,C.ye,blk()?'#46607A':C.gr,C.or])}
function cfgCat(sel){return cfgDough(CATS,CATS.map(c=>cnt(sel,i=>i.cat===c)),[C.lg,C.cy,BL(),blk()?'#46607A':C.gr])}
function cfgFocus(sel){return hbar(FOCUS.map(f=>t('fo')[f]),FOCUS.map(f=>cnt(sel,i=>i.focus[f])),[C.or,C.cy,C.ye,blk()?'#87C15F':C.dg,C.lg,blk()?'#46607A':C.gr])}
function areaRows(sel){const set=new Set([...AREAS_KNOWN,...sel.map(i=>i.area)]);return [...set].map(a=>({a,n:cnt(sel,i=>i.area===a)})).filter(x=>x.n||AREAS_KNOWN.includes(x.a)).sort((x,y)=>y.n-x.n)}
function cfgArea(sel){const r=areaRows(sel).filter(x=>x.n);return hbar(r.map(x=>aL(x.a)),r.map(x=>x.n),C.cy)}
function cfgRate(sel){const v=FOCUS.map(f=>{const a=sel.filter(i=>i.focus[f]);return div(cnt(a,i=>i.phase==='done'),cnt(a,isAppr))});
  return {type:'bar',data:{labels:FOCUS.map(f=>t('foShort')[f]),datasets:[{data:v,backgroundColor:[C.or,C.c60,C.c60,C.c60,C.c60,blk()?'#46607A':C.gr],borderRadius:5}]},
    options:{plugins:{legend:{display:false},vl:{on:true,fmt:fP}},scales:{y:{display:false,max:Math.max(.2,...v)*1.25,beginAtZero:true},x:{grid:{display:false}}}}}}
function cfgTop(P){const p=P.filter(x=>x.rew>0).slice(0,10);return hbar(p.map(x=>x.who),p.map(x=>st.lang==='en'?x.rew/fx():x.rew),BL(),v=>fN(v)+'\u00a0'+cur())}
function cfgReal(sel){const r=realizers(sel).slice(0,8);return {type:'bar',data:{labels:r.map(x=>x.who),datasets:[{label:t('lgDone'),data:r.map(x=>x.done),backgroundColor:C.lg,stack:'a',borderRadius:4},{label:t('lgOpen'),data:r.map(x=>x.open),backgroundColor:C.ye,stack:'a',borderRadius:4}]},
  options:{indexAxis:'y',plugins:{legend:{position:'bottom',labels:{boxWidth:12}}},scales:{x:{stacked:true,display:false},y:{stacked:true,grid:{display:false},ticks:{autoSkip:false}}}}}}
function cfgFunnel(M){return hbar(t('fun'),[M.total,M.sent,M.evald,M.appr,M.real],[BL(),'#0070B8',C.cy,C.c60,C.lg])}

/* ---------- views ---------- */
function kpi(label,val,sub,acc){return `<div class="kpi" style="--acc:${acc}"><span>${esc(label)}</span><b title="${esc(val)}">${val}</b><small>${sub}</small></div>`}
function panel(cls,title,hint,body){return `<div class="panel ${cls}"><h3>${esc(title)}</h3>${hint?`<p class="hint">${esc(hint)}</p>`:''}${body}</div>`}
const cv=(id,cls='')=>`<div class="chart ${cls}"><canvas id="${id}" role="img"></canvas></div>`;

function vOv(){const sel=selIdeas(),all=st.data.ideas,M=metrics(sel,all,st.data.rep,st.S),P=people(sel,all);
  const r=44,circ=2*Math.PI*r,off=circ*(1-Math.min(1,M.apprRate));
  const K=t('k'),KS=t('ks');
  const findings=[[t('f1')(fN(M.people),fP(M.repShare)),C.cy],[t('f2')(fP(M.bozpShare),fP(M.bozpRate)),C.cy],
    [t('f3')(fM(M.savings),fM(M.rewards),fP(div(M.savMax,M.savings))),C.dg],[t('f4')(fM(M.breakeven)),C.dg],
    [t('f5')(fN(M.inImpl),fN(M.noRealizer)),C.or],[t('f6')(fP(M.diam)),C.or],[t('f7')(fN(M.ytd),fN(M.ytdPrev),(M.ytdChg>=0?'+':'')+fP(M.ytdChg)),C.ye]];
  $('#v-ov').innerHTML=`
  <div class="board"><div class="board-scope">${esc(scopeTxt().charAt(0).toUpperCase()+scopeTxt().slice(1))} · ${esc(t('subtitle')(st.S.plant,fD(st.data.rep)))}</div>
   <div class="hero"><div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="${r}"/><circle class="arc" cx="50" cy="50" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/></svg>
     <div class="ringtxt"><b>${fN(M.apprRate*100)}<small style="font-size:24px">%</small></b><span>${esc(t('ringLbl'))}</span></div></div>
     <div class="herotxt"><b class="big">${esc(t('heroLead')(M.total,M.people))}</b><p>${esc(t('heroSub')(M.appr,M.evald))}</p></div></div>
   <div class="bstats"><div class="bstat"><b>${fN(M.real)}</b><span>${esc(t('bsReal'))}</span></div><div class="bstat"><b>${fM(M.rewards)}</b><span>${esc(t('bsRew'))}</span></div><div class="bstat"><b>${fM(M.chTot)}</b><span>${esc(t('bsChar'))}</span></div></div>
  </div>
  <div class="kpis">
   ${kpi(K.total,fN(M.total),KS.total(fN(M.sent),fN(M.drafts)),C.cy)}${kpi(K.people,fN(M.people),KS.people(fN(M.ipp,1),fP(M.repShare)),C.cy)}
   ${kpi(K.appr,fP(M.apprRate),KS.appr(fN(M.appr),fN(M.evald)),C.lg)}${kpi(K.realRate,fP(M.realRate),KS.realRate(fN(M.real),fN(M.appr),fP(div(M.real,M.sent))),C.lg)}
   ${kpi(K.rew,fM(M.rewards),KS.rew(fM(M.avgRew),fN(M.rewarded)),C.ye)}${kpi(K.sav,fM(M.savings),KS.sav(fN(M.savCnt),fM(M.savReal)),C.dg)}
   ${kpi(K.roi,fX(M.roi),KS.roi(fX(M.roiEx)),C.dg)}${kpi(K.ytd,(M.ytdChg>=0?'+':'')+fP(M.ytdChg),KS.ytd(fN(M.ytd),fN(M.ytdPrev)),C.or)}
   ${kpi(K.bozp,fP(M.bozpRate),KS.bozp(fN(M.bozpReal),fN(M.bozpAppr),fP(M.nbozpRate)),C.or)}${kpi(K.wait,fN(M.waiting),KS.wait(fN(M.inImpl)),C.or)}
   ${kpi(K.old,fN(M.old90),KS.old(fN(M.age)),C.or)}${kpi(K.char,fM(M.chTot),KS.char(fM(M.chDed),fM(M.chFirm)),C.lg)}
  </div>
  <h2>${esc(t('secTrend'))}</h2><div class="grid">${panel('c8',t('chMonthly'),t('chMonthlyH'),cv('chM','tall'))}${panel('c4',t('chYears'),'',cv('chY','tall'))}</div>
  <h2>${esc(t('secPipe'))}</h2><div class="grid">${panel('c4',t('chFunnel'),'',cv('chF'))}${panel('c4',t('chPhase'),'',cv('chP'))}${panel('c4',t('chCat'),'',cv('chC'))}</div>
  <h2>${esc(t('secWhere'))}</h2><div class="grid">${panel('c4',t('chFocus'),t('chFocusH'),cv('chFo'))}${panel('c4',t('chArea'),'',cv('chAr'))}${panel('c4',t('chRate'),t('chRateH'),cv('chRa'))}</div>
  <h2>${esc(t('secPeople'))}</h2><div class="grid">${panel('c4',t('chTop'),'',cv('chT','tall'))}${panel('c4',t('chReal'),'',cv('chR','tall'))}
   ${panel('c4',t('findT'),'',`<ul class="find">${findings.map(([s,c])=>`<li style="--fc:${c}">${esc(s)}</li>`).join('')}</ul><div class="reco">${t('reco')}</div>`)}</div>`;
  const mc=cfgMonthly();if(mc)mk('chM',mc);mk('chY',cfgYears());mk('chF',cfgFunnel(M));mk('chP',cfgPhase(M));mk('chC',cfgCat(sel));
  mk('chFo',cfgFocus(sel));mk('chAr',cfgArea(sel));mk('chRa',cfgRate(sel));mk('chT',cfgTop(P));mk('chR',cfgReal(sel));
}

function table(head,rows,opt={}){return `<div class="tw"><table class="${opt.cls||''}"><thead><tr>${head.map(h=>typeof h==='string'?`<th>${esc(h)}</th>`:`<th class="${h[1]}">${esc(h[0])}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
const tr=(cells,cls='',attr='')=>`<tr class="${cls}" ${attr}>${cells.map(c=>typeof c==='object'&&c!==null?`<td class="${c.c||''}">${c.v}</td>`:`<td>${c}</td>`).join('')}</tr>`;
const R=v=>({v,c:'r'}),Cc=v=>({v,c:'c'});

function vAn(){const sel=selIdeas(),all=st.data.ideas,M=metrics(sel,all,st.data.rep,st.S);
  const ys=[...st.years].sort((a,b)=>a-b);const Y=yearStats(all,ys);
  const yRows=Y.map(y=>tr([y.y,R(fN(y.n)),R(fN(y.people)),R(fN(y.newP)),R(fN(y.appr)),R(fN(y.real)),R(fM(y.rew)),R(fM(y.avgRew))]));
  const fRows=FOCUS.map(f=>{const a=sel.filter(i=>i.focus[f]),ap=cnt(a,isAppr),rj=cnt(a,i=>i.phase==='rej'),dn=cnt(a,i=>i.phase==='done');
    return tr([esc(t('fo')[f]),R(fN(a.length)),R(fP(div(a.length,sel.length))),R(fN(ap)),R(fN(dn)),R(fM(sumN(a,i=>i.rew))),R(fP(div(ap,ap+rj))),R(`<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end">${fP(div(dn,ap))}<div class="bar" style="width:70px"><i style="width:${Math.round(div(dn,ap)*100)}%;background:var(--lg)"></i></div></div>`)])});
  const bzF=b=>{const a=sel.filter(i=>i.focus.bozp===b),ap=cnt(a,isAppr),dn=cnt(a,i=>i.phase==='done'),rj=cnt(a,i=>i.phase==='rej');
    return [a.length,ap,dn,cnt(a,i=>i.phase==='appr'),rj,cnt(a,i=>i.phase==='wait'),cnt(a,i=>i.phase==='appr'&&!i.realizer),sumN(a,i=>i.rew),avg(a.filter(i=>i.lead!==null).map(i=>i.lead)),div(dn,ap),div(ap,ap+rj)]};
  const b1=bzF(true),b0=bzF(false),bt=b1.map((v,k)=>k<8?v+b0[k]:null);bt[8]=avg(sel.filter(i=>i.lead!==null).map(i=>i.lead));bt[9]=div(bt[2],bt[1]);bt[10]=div(bt[1],bt[1]+bt[4]);
  const bzFmt=(v,k)=>k===7?fM(v):k>=9?fP(v):fN(v);
  const bzRows=t('bz').map((l,k)=>tr([esc(l),R(bzFmt(b1[k],k)),R(bzFmt(b0[k],k)),R(bzFmt(bt[k],k))],k===9?'tot':''));
  const arRows=areaRows(sel).map(x=>{const a=sel.filter(i=>i.area===x.a);return tr([esc(aL(x.a)),R(fN(x.n)),R(fP(div(x.n,sel.length))),R(fN(new Set(a.map(i=>i.who)).size)),R(fN(cnt(a,isAppr))),R(fN(cnt(a,i=>i.phase==='done'))),R(fM(sumN(a,i=>i.rew)))])});
  const selfC=['ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT'];
  const calRows=selfC.map((s,ri)=>{const a=sel.filter(i=>i.self===s);const cells=CATS.map((c,ci)=>{const n=cnt(a,i=>i.cat===c);return {v:fN(n),c:'c hc',st:ci===ri}});
    return `<tr><td>${s}</td>${cells.map(c=>`<td class="${c.c}" style="${c.st?'background:var(--kl2);color:var(--kd)':''}">${c.v}</td>`).join('')}<td class="c">${fN(cnt(a,i=>!i.cat))}</td><td class="c"><b>${fN(a.length)}</b></td></tr>`});
  const rated=cnt(sel,i=>CATS.includes(i.cat));
  const catRows=CATS.map(c=>{const a=sel.filter(i=>i.cat===c);return tr([c,R(fN(a.length)),R(fP(div(a.length,rated))),R(fM(sumN(a,i=>i.rew))),R(fM(div(sumN(a,i=>i.rew),cnt(a,i=>i.rew>0))))])});
  const thRows=THEMES.map(h=>{const a=sel.filter(i=>i.theme===h);return tr([esc(h),R(fN(a.length)),R(fN(avg(a.filter(i=>i.coef!==null).map(i=>i.coef)),2)),R(fM(sumN(a,i=>i.rew)))])});
  const bandRows=t('bands').map((b,k)=>tr([b,R(fN(cnt(sel,i=>i.band===k))),R(fP(div(cnt(sel,i=>i.band===k),sel.length)))]));
  const grp=[i=>i.photo,i=>!i.photo,i=>i.nAuth>1,i=>i.nAuth===1];
  const drRows=t('dr').map((l,k)=>{const a=sel.filter(grp[k]),ap=cnt(a,isAppr),rj=cnt(a,i=>i.phase==='rej');return tr([esc(l),R(fN(a.length)),R(fN(ap)),R(fP(div(ap,ap+rj))),R(fM(div(sumN(a,i=>i.rew),cnt(a,i=>i.rew>0))))])});
  const RZ=realizers(sel);const reRows=RZ.map(x=>tr([esc(x.who),R(fN(x.n)),R(fN(x.done)),R(fN(x.open)),R(`<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end">${fP(div(x.done,x.n))}<div class="bar" style="width:70px"><i style="width:${Math.round(div(x.done,x.n)*100)}%;background:var(--lg)"></i></div></div>`)]));
  const kpiRows=[[t('k').total,fN(M.total)],[t('k').people,fN(M.people)],[T[st.lang].fun[2],fN(M.evald)],[t('hAppr'),fN(M.appr)],[t('k').appr,fP(M.apprRate)],[t('k').real,fN(M.real)],[t('k').realRate,fP(M.realRate)],
    [t('k').wait,fN(M.waiting)],[t('ph').draft,fN(M.drafts)],[t('k').rew,fM(M.rewards)],[t('k').sav,fM(M.savings)],[t('k').roi,fX(M.roi)],[t('dLead'),fN(M.lead)+' '+t('days')],[t('k').old,fN(M.old90)],[t('k').char,fM(M.chTot)]].map(r=>tr([esc(r[0]),R(`<b>${r[1]}</b>`)])).join('')
    +`<tr><td colspan="2" style="padding-top:10px"><b>${esc(t('phSplit'))}</b></td></tr>`
    +['done','appr','wait','rej','draft'].map(p=>tr(['&nbsp;&nbsp;'+esc(t('ph')[p]),R(fN(cnt(sel,i=>i.phase===p)))])).join('');
  $('#v-an').innerHTML=`<div class="vhead"><div><h2>${esc(t('anTitle'))}</h2><p class="sub">${esc(t('anSub'))} · ${esc(scopeTxt())}</p></div></div>
  <div class="grid">${panel('c4',t('tKpi'),'',table([t('hInd'),[t('hTotal'),'r']],[kpiRows]))}
   <div class="c8" style="display:flex;flex-direction:column;gap:16px">${panel('',t('tYears'),t('tYearsH'),table([t('hYear'),[t('hIdeas'),'r'],[t('hPeople'),'r'],[t('hNewP'),'r'],[t('hAppr'),'r'],[t('hReal'),'r'],[t('hRew'),'r'],[t('hAvgRew'),'r']],yRows))}
   ${panel('',t('tFocus'),t('focusNote'),table([t('chFocus'),[t('hIdeas'),'r'],[t('hShare'),'r'],[t('hAppr'),'r'],[t('hReal'),'r'],[t('hRew'),'r'],[t('hApprRate'),'r'],[t('hRealRate'),'r']],fRows))}</div>
   ${panel('c6',t('tBozp'),'',table([t('hInd'),[t('hBozp'),'r'],[t('hOther'),'r'],[t('hTotal'),'r']],bzRows))}
   ${panel('c6',t('tArea'),'',table([t('hArea'),[t('hIdeas'),'r'],[t('hShare'),'r'],[t('hPeople'),'r'],[t('hAppr'),'r'],[t('hReal'),'r'],[t('hRew'),'r']],arRows))}
   ${panel('c7',t('tCal'),t('tCalH'),table([t('hSelfTT'),...CATS.map(c=>[c,'c']),[t('hNone'),'c'],[t('hTotal'),'c']],calRows,{cls:'heat'})+`<p class="hint" style="margin-top:10px">${esc(t('calMatch'))}: <b>${fP(M.match)}</b> · ${esc(t('calDiam'))}: <b>${fP(M.diam)}</b></p>`)}
   ${panel('c5',t('tCat'),'',table([t('hCat'),[t('hIdeas'),'r'],[t('hShareRated'),'r'],[t('hRew'),'r'],[t('hAvgRew'),'r']],catRows))}
   ${panel('c6',t('tTheme'),'',table([t('hTheme'),[t('hIdeas'),'r'],[t('hCoef'),'r'],[t('hRew'),'r']],thRows))}
   ${panel('c6',t('tDrivers'),t('driversH'),table([t('hGroup'),[t('hIdeas'),'r'],[t('hAppr'),'r'],[t('hApprRate'),'r'],[t('hAvgRew'),'r']],drRows))}
   ${panel('c8',t('tWhen'),'',cv('chWd','short'))}${panel('c4',t('hBand'),'',table([t('hBand'),[t('hIdeas'),'r'],[t('hShare'),'r']],bandRows))}
   ${panel('c12',t('tReal'),t('noRealizer')(M.noRealizer),table([t('hRealizer'),[t('hAssigned'),'r'],[t('hReal'),'r'],[t('hOpen'),'r'],[t('hDoneRate'),'r']],reRows))}
  </div>`;
  mk('chWd',{type:'bar',data:{labels:t('wdl'),datasets:[{data:[0,1,2,3,4,5,6].map(d=>cnt(sel,i=>i.wd===d)),backgroundColor:C.cy,borderRadius:5}]},options:{plugins:{legend:{display:false},vl:{on:true}},scales:{y:{display:false,grace:'15%'},x:{grid:{display:false}}}}});
}

function vPe(){const sel=selIdeas(),all=st.data.ideas;let P=people(sel,all);const q=strip(st.peQ);if(q)P=P.filter(p=>strip(p.who).includes(q));
  const pod=people(sel,all).slice(0,3).map((p,i)=>`<div class="pod"><div class="medal m${i+1}">${p.rank}</div><div><b>${esc(p.who)}</b><small><b style="display:inline;font-size:15px;color:var(--kd)">${fM(p.rew)}</b> · ${esc(t('ideasN')(p.n))}</small></div></div>`).join('');
  const mx=Math.max(1,...P.map(p=>p.rew));
  const rows=P.map(p=>tr([Cc(`<b>${p.rank}</b>`),`<b>${esc(p.who)}</b>`,R(`<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><b>${fM(p.rew)}</b><div class="bar" style="width:70px"><i style="width:${Math.round(p.rew/mx*100)}%"></i></div></div>`),R(p.rew?fM(p.avg):'–'),R(fN(p.n)),R(fN(p.team)),R(fN(p.appr)),R(fN(p.real)),fD(p.first),fD(p.last),`<span class="lvl lvl-${level(p.rew)}">${esc(t('lvl')[level(p.rew)])}</span>`,esc(aL(p.area)),R(fN(p.total))]));
  $('#v-pe').innerHTML=`<div class="vhead"><div><h2>${esc(t('peTitle'))}</h2><p class="sub">${esc(t('peSub'))} · ${esc(scopeTxt())}</p></div></div>
   <div class="podium">${pod}</div>
   <div class="toolbar"><input class="search" id="peQ" type="search" placeholder="${esc(t('search'))}" value="${esc(st.peQ)}" aria-label="${esc(t('search'))}"></div>
   ${table([[t('hRank'),'c'],t('hWho'),[t('hRewCum'),'r'],[t('hAvgIdea'),'r'],[t('hIdeas'),'r'],[t('hTeam'),'r'],[t('hAppr'),'r'],[t('hReal'),'r'],t('hFirst'),t('hLast'),t('hLevel'),t('hMainArea'),[t('hAllTime'),'r']],rows)}
   <p class="hint">${esc(t('lvlNote')(fM))}</p>`;
  $('#peQ').oninput=e=>{st.peQ=e.target.value;const pos=e.target.selectionStart;vPe();const n=$('#peQ');n.focus();n.setSelectionRange(pos,pos)};
}

function stepOf(i){return i.phase==='wait'?t('step').wait:i.phase==='draft'?t('step').draft:!i.realizer?t('step').assign:t('step').verify}
function vAc(){const open=st.data.ideas.filter(i=>['wait','appr','draft'].includes(i.phase)).sort((a,b)=>b.age-a.age||a.date-b.date);const F=st.acF;
  let L=open.filter(i=>(!F.ph||i.phase===F.ph)&&(!F.area||i.area===F.area)&&(!F.real||(F.real==='-'?!i.realizer:(i.realizer||'').includes(F.real)))&&(!F.old||i.age>90));
  const q=strip(F.q);if(q)L=L.filter(i=>strip(`${i.id} ${i.title} ${i.who} ${i.realizer||''}`).includes(q));
  const areas=[...new Set(open.map(i=>i.area))].sort();const reals=[...new Set(open.flatMap(i=>i.realizer?i.realizer.split(',').map(s=>s.trim()):[]))].sort((a,b)=>a.localeCompare(b,'cs'));
  const chip=(v,l,n)=>`<button type="button" class="chip" data-acph="${v}" aria-pressed="${F.ph===v}">${esc(l)} <small>${n}</small></button>`;
  const rows=L.map(i=>tr([esc(i.id),`${esc(i.title)}${i.korr?` <span class="pill v-med">${esc(t('korMark'))}</span>`:''}`,esc(i.who),esc(aL(i.area)),fD(i.date),R(`<span class="${i.age>90?'age-hot':''}">${fN(i.age)}</span>`),pill(i.phase),i.realizer?esc(i.realizer):`<span class="age-hot">${esc(t('noReal'))}</span>`,esc(stepOf(i))],'click',`data-id="${esc(i.id)}"`));
  $('#v-ac').innerHTML=`<div class="vhead"><div><h2>${esc(t('acTitle'))}</h2><p class="sub">${esc(t('acSub'))}</p></div></div>
   <div class="toolbar">${chip('',t('allPhases'),open.length)}${['wait','appr','draft'].map(p=>chip(p,phL(p),cnt(open,i=>i.phase===p))).join('')}
    <select class="sel" id="acArea" aria-label="${esc(t('hArea'))}"><option value="">${esc(t('allAreas'))}</option>${areas.map(a=>`<option value="${esc(a)}" ${F.area===a?'selected':''}>${esc(aL(a))}</option>`).join('')}</select>
    <select class="sel" id="acReal" aria-label="${esc(t('hRealizer'))}"><option value="">${esc(t('allReal'))}</option><option value="-" ${F.real==='-'?'selected':''}>${esc(t('noReal'))}</option>${reals.map(a=>`<option value="${esc(a)}" ${F.real===a?'selected':''}>${esc(a)}</option>`).join('')}</select>
    <button type="button" class="chip" id="acOld" aria-pressed="${F.old}">${esc(t('onlyOld'))} <small>${cnt(open,i=>i.age>90)}</small></button>
    <input class="search" id="acQ" type="search" placeholder="${esc(t('search'))}" value="${esc(F.q)}" aria-label="${esc(t('search'))}"></div>
   ${table([t('hId'),t('hTitle'),t('hSub'),t('hArea'),t('hDate'),[t('hAge'),'r'],t('hPhase'),t('hRealizer'),t('hStep')],rows)}
   <p class="hint">${esc(t('ideasN')(L.length))}</p>`;
  $$('[data-acph]').forEach(b=>b.onclick=()=>{st.acF.ph=b.dataset.acph;vAc()});
  $('#acArea').onchange=e=>{st.acF.area=e.target.value;vAc()};$('#acReal').onchange=e=>{st.acF.real=e.target.value;vAc()};
  $('#acOld').onclick=()=>{st.acF.old=!st.acF.old;vAc()};
  $('#acQ').oninput=e=>{st.acF.q=e.target.value;const pos=e.target.selectionStart;vAc();const n=$('#acQ');n.focus();n.setSelectionRange(pos,pos)};
}

function numIn(path,val,step='1'){return `<input class="cellin inp num" type="number" step="${step}" data-set="${path}" value="${val??''}" style="max-width:140px;text-align:right">`}
function vRoi(){const sel=selIdeas(),all=st.data.ideas,M=metrics(sel,all,st.data.rep,st.S),S=st.S,c=S.costs;
  const cs=t('cst'),cn=t('cstN');
  const costRows=[[cs[0],fM(M.rew1),cn[0]],[cs[1],fM(M.rew2),cn[1]],[cs[2],fM(M.chDed),cn[2]],[cs[3],fM(M.chFirm),cn[3]],[cs[4],fM(M.costData),cn[4]],
    [cs[5],numIn('costs.events',c.events),cn[5]],[cs[6],numIn('costs.hours',c.hours),cn[6]],[cs[7],numIn('costs.rate',c.rate),cn[7]],[cs[8],numIn('costs.extra',c.extra),cn[8]]]
    .map(r=>tr([esc(r[0]),R(r[1]),`<span class="muted">${esc(r[2])}</span>`])).concat(tr([`<b>${esc(cs[9])}</b>`,R(`<b>${fM(M.cost)}</b>`),''],'tot'));
  const top=sel.filter(i=>i.sav>0).sort((a,b)=>b.sav-a.sav).slice(0,10);
  const benRows=top.map(i=>tr([esc(i.title),R(fM(i.sav)),R(fM(i.rew||0)),R(i.rew?fN(i.sav/i.rew)+'×':'–'),esc(i.who),pill(i.phase),`${i.year} · ${esc(i.place)}`],'click',`data-id="${esc(i.id)}"`)).concat(tr([`<b>${esc(t('k').sav)}</b>`,R(`<b>${fM(M.savings)}</b>`),'','','','',''],'tot'));
  const scen=['ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT'].map(k=>{const n=cnt(sel,i=>i.cat===k&&isAppr(i)),v=+S.scenario[k]||0,r=sumN(sel.filter(i=>i.cat===k),i=>i.rew);return {k,n,v,e:n*v,r}});
  const scTot={n:sumN(scen,s=>s.n),e:sumN(scen,s=>s.e),r:sumN(scen,s=>s.r)};
  const scRows=scen.map(s=>tr([s.k,R(fN(s.n)),R(numIn(`scenario.${s.k}`,s.v)),R(fM(s.e)),R(fM(s.r)),R(s.r?fX(s.e/s.r):'–')])).concat(tr([`<b>${esc(t('hEstTot'))}</b>`,R(fN(scTot.n)),'',R(`<b>${fM(scTot.e)}</b>`),R(fM(scTot.r)),R(fX(div(scTot.e,M.cost)))],'tot'));
  const mdRows=CATS.map(k=>tr([k,R(numIn(`bases.${k}`,S.bases[k])),R(fM((+S.bases[k]||0)*1.5)),R(fM((+S.bases[k]||0)*3))]));
  const chk=all.filter(i=>i.rew1!==null).sort((a,b)=>a.date-b.date);const devN=cnt(chk,i=>i.dev!==null&&Math.abs(i.dev)>0.5);
  const ckRows=chk.map(i=>tr([esc(i.title),i.cat||'—',R(i.coef===null?'—':fN(i.coef,1)),R(fM(i.rew1)),R(i.model===null?'—':fM(i.model)),R(i.dev===null?'—':`<span class="pill ${Math.abs(i.dev)>0.5?'v-bad':'v-good'}">${Math.abs(i.dev)>0.5?fM(i.dev):'✓ 0'}</span>`),`${esc(i.who)} (${i.nAuth})`],'click',`data-id="${esc(i.id)}"`));
  $('#v-roi').innerHTML=`<div class="vhead"><div><h2>${esc(t('roiTitle'))}</h2><p class="sub">${esc(t('roiSub'))} · ${esc(scopeTxt())}</p></div></div>
   <div class="kpis" style="margin-top:0">${kpi(t('roiMain'),fX(M.roi),esc(t('roiMainH')),C.dg)}${kpi(t('roiEx'),fX(M.roiEx),esc(t('roiTop')(fP(div(M.savMax,M.savings)))),C.dg)}
    ${kpi(t('roiNet'),fM(M.net),'',C.lg)}${kpi(t('roiPay'),fN(M.payback,1),'',C.lg)}${kpi(t('roiBE'),fM(M.breakeven),esc(t('roiBEH')),C.or)}${kpi(t('cst')[9],fM(M.cost),'',C.cy)}</div>
   <p class="hint">${esc(t('roiNote'))}</p>
   <div class="grid">${panel('c6',t('secCost'),'',table([t('hItem'),[t('hAmount'),'r'],t('hNote')],costRows))}
    ${panel('c6',t('secBen'),'',table([t('hTitle'),[t('hBen'),'r'],[t('hRewI'),'r'],[t('hMult'),'r'],t('hSub'),t('hPhase'),t('hYearLoc')],benRows))}
    ${panel('c7',t('secScen'),t('secScenH'),table([t('hCat'),[t('hApprN'),'r'],[t('hAvgSave'),'r'],[t('hEstim'),'r'],[t('hRew'),'r'],[t('hMult'),'r']],scRows)+`<p class="hint" style="margin-top:8px">${esc(t('scenNote'))}</p>`)}
    ${panel('c5',t('secModel'),t('secModelH'),table([t('hCat'),[t('hBase'),'r'],[t('hEx15'),'r'],[t('hEx3'),'r']],mdRows))}
    ${panel('c12',t('secCheck'),t('secCheckH'),`<p class="hint"><b>${esc(t('devCount')(devN))}</b></p>`+table([t('hTitle'),t('hCat'),[t('hCoef'),'r'],[t('hRewardI'),'r'],[t('hModel'),'r'],[t('hDev'),'r'],t('hSub')],ckRows))}</div>`;
  bindSetInputs('#v-roi');
}
function bindSetInputs(root){$$(root+' [data-set]').forEach(el=>el.onchange=e=>{const p=el.dataset.set.split('.');let o=st.S;for(let k=0;k<p.length-1;k++)o=o[p[k]];
  let v=el.type==='number'?(el.value===''?0:+el.value):el.value;if(el.dataset.pct)v=v/100;o[p[p.length-1]]=v;saveSettings();recompute();toast(t('saved'))})}

function vBm(){const B=bench(st.data.ideas,st.data.rep,st.S),py=B.y-1,cy=B.y;
  const rows=[['ideas',321,null,'Neckel – Idea Management Benchmark 2023',v=>fN(v),true],['part',.29,.20,'Landmann & Schat 2018 (Neckel 2023: 14,2 %)',fP,true],['pos',.43,.45,'Landmann & Schat 2018',fP,true],
    ['conf',.43,.45,'Landmann & Schat 2018',fP,true],['lead',106,90,'Landmann & Schat 2018',v=>fN(v),false],['ben',281,76,'Landmann & Schat 2023 (2018: Ø 597 €, medián 219 €)',fE,true],
    ['benEx',281,76,'Landmann & Schat 2023',fE,true],['med',4353,1728,'Landmann & Schat 2023',fE,true],['rew',75,19,'Landmann & Schat 2018',fE,true]];
  const vd=(v,a,m,hb)=>{if(!v)return ['na',''];if(hb){if(v>=a*1.05)return ['good','v-good'];if(v>=a*.95)return ['avg','v-mid'];if(m!==null&&v>=m)return ['med','v-med'];return ['bad','v-bad']}
    if(v<=a*.95)return ['fast','v-good'];if(v<=a*1.05)return ['avg','v-mid'];if(m!==null&&v<=m)return ['medf','v-med'];return ['bad','v-bad']};
  const VD=t('vd');
  const tRows=rows.map(([k,a,m,src,f,hb],ix)=>{const p=B.prev[k],c=B.cur[k],vp=vd(p,a,m,hb),vc=vd(c,a,m,hb);
    return tr([esc(t('bmRows')[ix]),R(`<b>${f(p)}</b>`),R(`<b>${f(c)}</b>`),R(f(a)),R(m===null?'':f(m)),`<span class="muted">${esc(src)}</span>`,`<span class="pill ${vp[1]}">${esc(VD[vp[0]])}</span>`,`<span class="pill ${vc[1]}">${esc(VD[vc[0]])}</span>`])});
  const idxK=[0,1,2,3,4,5,7,8];const idx=idxK.map(ix=>{const [k,a,,,,hb]=rows[ix];const f=v=>Math.min(3,hb?div(v,a):(v?a/v:0));return [f(B.prev[k]),f(B.cur[k])]});
  const wc=t('wc'),wcv=[[0.53,0.5],[20,0.8],[30,0.9],[11,0.99]];
  const wRows=[tr([`<b>Krupka ${py}</b>`,R(fN(B.prev.ideas/1000,2)),R(fP(B.prev.conf)),`<span class="muted">${esc(t('wcKrupka'))}</span>`],'tot')].concat(wc.map((w,i)=>tr([esc(w[0]),R(fN(wcv[i][0],2)),R(fP(wcv[i][1])),`<span class="muted">${esc(w[1])}</span>`])));
  const src=[['Neckel, H.: Idea Management Benchmark Report 2023 (Qmarkets)','https://qmarkets.net/resources/article/continuous-improvement-tools-and-benchmarks/'],
    ['Landmann & Schat 2018 – Kennzahlen im Ideenmanagement (TU Chemnitz)','https://www.bibliothek.tu-chemnitz.de/ojs/index.php/awlC/article/view/230/110'],
    ['Landmann & Schat 2023 – Zeitschrift für Arbeitswissenschaft','https://repository.iu.org/server/api/core/bitstreams/f7058899-092e-4a24-ada6-1d45aee9d904/content'],
    ['Getz, I. – srovnání systémů (Univ. Oradea, 2008)','https://imt.uoradea.ro/auo.fmte/files-2008/MIE_files/CUC%20SUNHILDE%203.pdf'],
    ['APO – Harnessing collective wisdom through employee suggestion schemes','https://apo-tokyo.org/wp-content/uploads/2014/07/pmtt_004.pdf'],['Gemba Academy – Toyota suggestion system','https://blog.gembaacademy.com/?p=38'],
    ['Disruptor League – 11 facts about managing employee idea programs','https://www.disruptorleague.com/2016/02/18/11-unexpected-facts-about-managing-employee-idea-programs/']];
  $('#v-bm').innerHTML=`<div class="vhead"><div><h2>${esc(t('bmTitle'))}</h2><p class="sub">${esc(t('bmSub'))} ${esc(t('bmHead'))}</p></div></div>
   ${table([t('hInd'),[`Krupka ${py}`,'r'],[`Krupka ${cy}`,'r'],[t('hBench'),'r'],[t('hBenchMed'),'r'],t('hSrc'),`${t('hRating')} ${py}`,`${t('hRating')} ${cy}`],tRows)}
   <p class="hint">${esc(t('bmNote'))}</p>
   <div class="grid" style="margin-top:8px">${panel('c7',t('bmIdx'),t('bmIdxH'),cv('chBm','tall'))}
    ${panel('c5',t('bmStr'),'',`<ul class="find">${[t('bs1')(py,fN(B.prev.ideas),B.prev.ideas>=321),t('bs2')(fP(B.cur.pos),cy),t('bs3')(fE(B.prev.med)),t('bs4')(fE(B.cur.rew),cy)].map(s=>`<li style="--fc:${C.lg}">${esc(s)}</li>`).join('')}</ul>
     <h3 style="margin-top:14px">${esc(t('bmOpp'))}</h3><ul class="find">${[t('bo1')(fP(B.cur.conf),cy),t('bo2')(cy,fP(B.cur.part)),t('bo3'),t('bo4')].map(s=>`<li style="--fc:${C.or}">${esc(s)}</li>`).join('')}</ul>`)}
    ${panel('c12',t('bmWorld'),t('bmWorldH'),table([t('hRef'),[t('hIpe'),'r'],[t('hImpl'),'r'],t('hNote')],wRows))}
    ${panel('c12',t('bmSrcT'),'',`<ul class="find">${src.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul>`)}</div>`;
  mk('chBm',{type:'bar',data:{labels:t('bmShort'),datasets:[{label:String(py),data:idx.map(x=>x[0]),backgroundColor:BL(),borderRadius:4},{label:String(cy),data:idx.map(x=>x[1]),backgroundColor:C.cy,borderRadius:4}]},
    options:{indexAxis:'y',plugins:{legend:{position:'bottom',labels:{boxWidth:12}},vl:{on:true,fmt:fP},annotation:{}},scales:{x:{min:0,max:3.3,ticks:{callback:v=>v<=3?fP(v):''}},y:{grid:{display:false}}}}});
}

function vId(){const sel=selIdeas();const F=st.idF;let L=sel.filter(i=>(!F.ph||i.phase===F.ph)&&(!F.area||i.area===F.area));const q=strip(F.q);
  if(q)L=L.filter(i=>strip(`${i.id} ${i.title} ${i.who} ${i.team} ${i.realizer||''} ${i.place} ${i.co||''}`).includes(q));
  L=[...L].sort((a,b)=>b.date-a.date);
  const areas=[...new Set(sel.map(i=>i.area))].sort();
  const rows=L.map(i=>tr([esc(i.id),fD(i.date),`${esc(i.title)}${i.korr?` <span class="pill v-med">${esc(t('korMark'))}</span>`:''}${i.src==='M'?` <span class="pill v-mid">${esc(i.source)}</span>`:''}`,esc(i.who),esc(aL(i.area)),pill(i.phase),R(i.rew?fM(i.rew):''),R(i.sav?fM(i.sav):'')],'click',`data-id="${esc(i.id)}"`));
  $('#v-id').innerHTML=`<div class="vhead"><div><h2>${esc(t('idTitle'))}</h2><p class="sub">${esc(t('idSub'))} · ${esc(scopeTxt())}</p></div></div>
   <div class="toolbar"><select class="sel" id="idPh"><option value="">${esc(t('allPhases'))}</option>${PHASES.map(p=>`<option value="${p}" ${F.ph===p?'selected':''}>${esc(phL(p))}</option>`).join('')}</select>
    <select class="sel" id="idAr"><option value="">${esc(t('allAreas'))}</option>${areas.map(a=>`<option value="${esc(a)}" ${F.area===a?'selected':''}>${esc(aL(a))}</option>`).join('')}</select>
    <input class="search" id="idQ" type="search" placeholder="${esc(t('search'))}" value="${esc(F.q)}"></div>
   ${table([t('hId'),t('hDate'),t('hTitle'),t('hSub'),t('hArea'),t('hPhase'),[t('hRew2'),'r'],[t('hSav'),'r']],rows)}<p class="hint">${esc(t('ideasN')(L.length))}</p>`;
  $('#idPh').onchange=e=>{st.idF.ph=e.target.value;vId()};$('#idAr').onchange=e=>{st.idF.area=e.target.value;vId()};
  $('#idQ').oninput=e=>{st.idF.q=e.target.value;const pos=e.target.selectionStart;vId();const n=$('#idQ');n.focus();n.setSelectionRange(pos,pos)};
}

/* ---------- idea detail drawer + correction ---------- */
function openIdea(id){const i=st.data.ideas.find(x=>String(x.id)===String(id));if(!i)return;const k=(st.S.kor||[]).find(x=>String(x.id)===String(i.id))||{};
  const dl=(a,b)=>b===null||b===undefined||b===''?'':`<dt>${esc(a)}</dt><dd>${b}</dd>`;
  const areas=[...new Set([...AREAS_KNOWN,...(st.S.areaMap||[]).map(x=>x[1])])];
  $('#drBody').innerHTML=`<p class="hint" style="margin:0 0 4px">ID ${esc(i.id)} · ${fD(i.date)} · ${esc(i.src==='E'?'POKA':i.source)}</p><h3 id="drTitle">${esc(i.title)}</h3>${pill(i.phase)}
   <dl class="dl">${dl(t('hSub'),esc(i.who))}${dl(t('dTeam'),esc(i.team))}${dl(t('dArea'),esc(aL(i.area)))}${dl(t('dPlace'),esc(i.place))}${dl(t('dFocus'),esc(i.focusTxt))}
   ${dl(t('dSelf'),esc(i.self||''))}${dl(t('dCat'),esc(i.cat||''))}${dl(t('dTheme'),i.theme?`${esc(i.theme)} (${fN(i.coef,1)})`:'')}${dl(t('dTtz'),esc(i.ttz||''))}${dl(t('dReal'),esc(i.realizer||''))}
   ${dl(t('dDone'),i.ddate!==null?fD(i.ddate):'')}${dl(t('dLead'),i.lead!==null?`${fN(i.lead)} ${t('days')}`:'')}${dl(t('dAge'),i.age!==null?`${fN(i.age)} ${t('days')}`:'')}
   ${dl(t('dRew1'),i.rew1!==null?fM(i.rew1):'')}${dl(t('dRew2'),i.rew2!==null?fM(i.rew2):'')}${dl(t('dModel'),i.model!==null?fM(i.model):'')}${dl(t('dSav'),i.sav?fM(i.sav):'')}${dl(t('dCost'),i.cost?fM(i.cost):'')}
   ${dl(t('dPhoto'),i.photo?t('yes'):t('no'))}${dl(t('dNote'),esc(i.note))}</dl>
   ${[['dCo','co'],['dProc','proc'],['dJak','jak']].map(([l,f])=>i[f]?`<div class="txtblk"><b>${esc(t(l))}</b>${esc(i[f])}</div>`:'').join('')}
   <div class="panel" style="margin-top:16px;background:var(--surface2)"><h3>${esc(t('korT'))}</h3><p class="hint">${esc(t('korH'))}</p>
    <div class="form"><label class="fld">${esc(t('korPhase'))}<select id="kPh"><option value="">${esc(t('keep'))}</option>${[...PHASES,'excl'].map(p=>`<option value="${PHASE_CZ[p]}" ${PH_FROM_TEXT(k.phase)===p?'selected':''}>${esc(phL(p))}</option>`).join('')}</select></label>
     <label class="fld">${esc(t('korArea'))}<select id="kAr"><option value="">${esc(t('keep'))}</option>${areas.map(a=>`<option value="${esc(a)}" ${k.area===a?'selected':''}>${esc(aL(a))}</option>`).join('')}</select></label>
     <label class="fld">${esc(t('korRew'))}<input id="kRw" type="number" value="${k.rew1??''}"></label><label class="fld">${esc(t('korSav'))}<input id="kSv" type="number" value="${k.sav??''}"></label></div>
    <label class="fld" style="margin-top:10px">${esc(t('korNote'))}<input id="kNt" value="${esc(k.note||'')}"></label>
    <div class="btnrow"><button type="button" class="chip upbtn" id="kSave">${esc(t('save'))}</button>${i.korr?`<button type="button" class="chip danger" id="kDel">${esc(t('del'))}</button>`:''}</div></div>`;
  $('#drawer').hidden=false;$('.drclose').focus();
  $('#kSave').onclick=()=>{const o={id:i.id,phase:$('#kPh').value,area:$('#kAr').value,rew1:$('#kRw').value===''?'':+$('#kRw').value,sav:$('#kSv').value===''?'':+$('#kSv').value,note:$('#kNt').value};
    st.S.kor=(st.S.kor||[]).filter(x=>String(x.id)!==String(i.id));if(o.phase||o.area||o.rew1!==''||o.sav!==''||o.note)st.S.kor.push(o);saveSettings();recompute();openIdea(i.id);toast(t('saved'))};
  const del=$('#kDel');if(del)del.onclick=()=>{st.S.kor=(st.S.kor||[]).filter(x=>String(x.id)!==String(i.id));saveSettings();recompute();openIdea(i.id)};
}
function closeDrawer(){$('#drawer').hidden=true}

/* ---------- settings ---------- */
function vSt(){const S=st.S,D=st.data;const nn=[...D.issues.newNames].sort((a,b)=>a.localeCompare(b,'cs'));
  const fld=(l,inner,h)=>`<label class="fld">${esc(l)}${inner}${h?`<small>${esc(h)}</small>`:''}</label>`;
  const ideaT=id=>{const x=D.ideas.find(i=>String(i.id)===String(id))||(D.issues&&D.issues.excluded||[]).find(i=>String(i.id)===String(id));return x?x.title:''};
  const korRows=(S.kor||[]).map((k,ix)=>tr([esc(k.id),esc(ideaT(k.id)),esc(k.phase?phL(PH_FROM_TEXT(k.phase)):''),esc(k.area?aL(k.area):''),R(k.rew1!==''&&k.rew1!==undefined&&k.rew1!==null?fN(+k.rew1):''),R(k.sav!==''&&k.sav!==undefined&&k.sav!==null?fN(+k.sav):''),esc(k.note||''),
    `<button type="button" class="chip" data-open="${esc(k.id)}">${esc(t('edit'))}</button> <button type="button" class="chip danger" data-delkor="${ix}">${esc(t('del'))}</button>`]));
  const manRows=(S.manual||[]).map((m,ix)=>tr([esc(m.id),esc(m.date||''),esc(m.title||''),esc(m.names||''),esc(m.area?aL(m.area):''),R(m.rew1?fN(+m.rew1):''),esc(m.zdroj||''),
    `<button type="button" class="chip" data-editman="${ix}">${esc(t('edit'))}</button> <button type="button" class="chip danger" data-delman="${ix}">${esc(t('del'))}</button>`]));
  const nmRows=(S.nameMap||[]).map((r,ix)=>tr([`<input class="cellin" data-nm="${ix}.0" value="${esc(r[0])}">`,`<input class="cellin" data-nm="${ix}.1" value="${esc(r[1])}">`,`<button type="button" class="chip danger" data-delnm="${ix}">${esc(t('del'))}</button>`]));
  const arRows=(S.areaMap||[]).map((r,ix)=>tr([`<input class="cellin" data-am="${ix}.0" value="${esc(r[0])}">`,`<input class="cellin" data-am="${ix}.1" value="${esc(r[1])}" list="areaList">`,`<button type="button" class="chip danger" data-delam="${ix}">${esc(t('del'))}</button>`]));
  const nnRows=nn.map(n=>tr([esc(n),`<input class="cellin" data-newname="${esc(n)}" placeholder="${esc(n)}">`,`<button type="button" class="chip" data-addnn="${esc(n)}">${esc(t('save'))}</button>`]));
  const areas=[...new Set([...AREAS_KNOWN,...(S.areaMap||[]).map(x=>x[1])])];
  $('#v-st').innerHTML=`<div class="vhead"><div><h2>${esc(t('stTitle'))}</h2><p class="sub">${esc(t('stSub'))}</p></div></div>
   <datalist id="areaList">${areas.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>
   <div class="grid">
   ${panel('c12',t('stParams'),'',`<div class="form">
     ${fld(t('pPlant'),`<input class="inp" data-set="plant" value="${esc(S.plant)}">`,t('pPlantH'))}${fld(t('pRep'),`<input class="inp" type="date" data-set="reportDate" value="${esc(S.reportDate||'')}">`,t('pRepH'))}
     ${fld(t('pChar'),`<input class="inp" type="number" step="1" data-pct="1" data-set="charity" value="${Math.round((+S.charity||0)*100)}">`)}${fld(t('pOrg'),`<input class="inp" type="number" step="5" data-pct="1" data-set="orgMult" value="${Math.round((+S.orgMult||0)*100)}">`)}
     ${fld(t('pHc'),`<input class="inp" type="number" data-set="headcount" value="${esc(S.headcount)}">`)}${fld(t('pFx'),`<input class="inp" type="number" step="0.01" data-set="fx" value="${esc(S.fx)}">`,t('pFxH'))}</div>`)}
   ${nn.length?panel('c12',t('newNamesT')+` (${nn.length})`,t('newNamesH'),table([t('hVariant'),t('hCanon'),''],nnRows)):''}
   ${panel('c12',t('stManual'),t('stManualH'),table([t('hId'),t('hDate'),t('hTitle'),t('hSub'),t('hArea'),[t('hRew2'),'r'],t('dSrc'),''],manRows)+manForm())}
   ${panel('c12',t('stKor'),t('stKorH'),table([t('hId'),t('hTitle'),t('korPhase'),t('korArea'),[t('korRew'),'r'],[t('korSav'),'r'],t('korNote'),''],korRows))}
   ${panel('c6',t('stNames'),t('stNamesH'),table([t('hVariant'),t('hCanon'),''],nmRows)+`<div class="btnrow"><button type="button" class="chip" id="addNm">+ ${esc(t('add'))}</button></div>`)}
   ${panel('c6',t('stAreas'),t('stAreasH'),table([t('hKey'),t('hArea'),''],arRows)+`<div class="btnrow"><button type="button" class="chip" id="addAm">+ ${esc(t('add'))}</button></div>`)}
   ${panel('c12',t('stData'),'',`<p>${st.exp?t('dataInfo')(esc(st.exp.file),fD(Math.floor(st.exp.at/DAY)),st.exp.rows.length):esc(t('noData'))}</p>
     <div class="btnrow"><button type="button" class="chip" id="expSet">${esc(t('bExpSet'))}</button><button type="button" class="chip" id="impSet">${esc(t('bImpSet'))}</button><button type="button" class="chip danger" id="clrAll">${esc(t('bClear'))}</button></div>`)}
   ${panel('c12',t('stMethod'),'',`<dl class="dl">${t('meth').map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`)}
   </div>`;
  bindSetInputs('#v-st');
  $$('[data-delkor]').forEach(b=>b.onclick=()=>{st.S.kor.splice(+b.dataset.delkor,1);saveSettings();recompute()});
  $$('[data-open]').forEach(b=>b.onclick=()=>openIdea(b.dataset.open));
  $$('[data-delman]').forEach(b=>b.onclick=()=>{if(!confirm(t('confirmDel')))return;st.S.manual.splice(+b.dataset.delman,1);saveSettings();recompute()});
  $$('[data-editman]').forEach(b=>b.onclick=()=>{st.editMan=+b.dataset.editman;vSt();const f=$('#manForm');f.open=true;f.scrollIntoView({behavior:'smooth',block:'center'})});
  const nmUpd=(sel,arr)=>$$(sel).forEach(el=>el.onchange=()=>{const [i,j]=el.dataset[sel==='[data-nm]'?'nm':'am'].split('.');arr()[+i][+j]=el.value;saveSettings();recompute()});
  nmUpd('[data-nm]',()=>st.S.nameMap);nmUpd('[data-am]',()=>st.S.areaMap);
  $$('[data-delnm]').forEach(b=>b.onclick=()=>{st.S.nameMap.splice(+b.dataset.delnm,1);saveSettings();recompute()});
  $$('[data-delam]').forEach(b=>b.onclick=()=>{st.S.areaMap.splice(+b.dataset.delam,1);saveSettings();recompute()});
  $('#addNm').onclick=()=>{st.S.nameMap.push(['','']);saveSettings();vSt()};$('#addAm').onclick=()=>{st.S.areaMap.push(['','']);saveSettings();vSt()};
  $$('[data-addnn]').forEach(b=>b.onclick=()=>{const n=b.dataset.addnn,inp=$$('[data-newname]').find(x=>x.dataset.newname===n);const v=(inp.value||n).trim();st.S.nameMap.push([n,v]);saveSettings();recompute();toast(t('saved'))});
  $('#expSet').onclick=exportSettings;$('#impSet').onclick=()=>$('#fileIn').click();
  $('#clrAll').onclick=async()=>{if(!confirm(t('clearQ')))return;try{localStorage.removeItem(LS_SET)}catch(e){}await idbSet('export',undefined);st.exp=null;st.S=loadSettings();st.demo=false;showEmpty();toast(t('cleared'))};
  bindManForm();
}
function manForm(){const m=st.editMan!==undefined&&st.editMan!==null?st.S.manual[st.editMan]:{};const areas=[...new Set([...AREAS_KNOWN,...(st.S.areaMap||[]).map(x=>x[1])])];
  const f=(id,l,inner)=>`<label class="fld">${esc(t(l))}${inner}</label>`;const v=k=>esc(m[k]??'');
  return `<details id="manForm" style="margin-top:12px"><summary class="chip" style="list-style:none">+ ${esc(t('mAdd'))}</summary><div class="form" style="margin-top:12px">
   ${f('id','mId',`<input data-m="id" value="${v('id')}">`)}${f('date','mDate',`<input type="date" data-m="date" value="${v('date')}">`)}${f('title','mTitle',`<input data-m="title" value="${v('title')}">`)}
   ${f('names','mNames',`<input data-m="names" value="${v('names')}">`)}${f('loc','mLoc',`<input data-m="loc" value="${v('loc')}">`)}
   ${f('area','mArea',`<select data-m="area"><option value=""></option>${areas.map(a=>`<option value="${esc(a)}" ${m.area===a?'selected':''}>${esc(aL(a))}</option>`).join('')}</select>`)}
   ${f('focus','mFocus',`<select data-m="focus"><option value=""></option>${['Zdravá a bezpečná práce','Kvalita a reklamace','Energie a účinnost','MUDA','Scrap','Jiné'].map(a=>`<option ${m.focus===a?'selected':''}>${a}</option>`).join('')}</select>`)}
   ${f('ttz','mTtz',`<select data-m="ttz"><option value=""></option>${['SCHVÁLENO','ZAMÍTNUTO'].map(a=>`<option ${m.ttz===a?'selected':''}>${a}</option>`).join('')}</select>`)}
   ${f('cat','mCat',`<select data-m="cat"><option value=""></option>${CATS.map(a=>`<option ${m.cat===a?'selected':''}>${a}</option>`).join('')}</select>`)}
   ${f('rew1','mRew1',`<input type="number" data-m="rew1" value="${v('rew1')}">`)}${f('sav','mSav',`<input type="number" data-m="sav" value="${v('sav')}">`)}
   ${f('resp','mResp',`<input data-m="resp" value="${v('resp')}">`)}${f('ddate','mDdate',`<input type="date" data-m="ddate" value="${v('ddate')}">`)}
   ${f('photo','mPhoto',`<select data-m="photo"><option value="NE">${esc(t('no'))}</option><option value="ANO" ${m.photo==='ANO'?'selected':''}>${esc(t('yes'))}</option></select>`)}
   ${f('zdroj','mZdroj',`<input data-m="zdroj" value="${esc(m.zdroj??'Issue management')}">`)}</div>
   <label class="fld" style="margin-top:10px">${esc(t('mCo'))}<textarea data-m="co" rows="2">${v('co')}</textarea></label><label class="fld" style="margin-top:10px">${esc(t('mNote'))}<input data-m="note" value="${v('note')}"></label>
   <div class="btnrow"><button type="button" class="chip upbtn" id="manSave">${esc(t('save'))}</button><button type="button" class="chip" id="manCancel">${esc(t('cancel'))}</button></div></details>`}
function bindManForm(){const s=$('#manSave');if(!s)return;
  s.onclick=()=>{const o={};$$('[data-m]').forEach(el=>{const k=el.dataset.m;let v=el.value.trim();if(['rew1','sav'].includes(k))v=v===''?'':+v;if(v!=='')o[k]=v});
    if(!o.id||!o.date){toast(t('mId')+' + '+t('mDate'));return}
    st.S.manual=st.S.manual||[];if(st.editMan!==undefined&&st.editMan!==null)st.S.manual[st.editMan]=o;else st.S.manual.push(o);st.editMan=null;saveSettings();recompute();toast(t('saved'))};
  $('#manCancel').onclick=()=>{st.editMan=null;vSt()};
}

/* ---------- render / navigation ---------- */
function applyLang(){document.documentElement.lang=st.lang;$$('[data-i]').forEach(el=>{const v=t(el.dataset.i);if(typeof v==='string')el.textContent=v});
  $$('.seg.lang button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===st.lang)));
  $('#yearSel').options.length&&($('#yearSel').options[0].textContent=t('all'));}
function render(){if(!st.data)return;applyLang();chartBase();killCharts();banner();
  $('#subtitle').textContent=t('subtitle')(st.S.plant,fD(st.data.rep))+(st.exp?` · ${st.exp.file}`:'');
  $$('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===st.view)));
  $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+st.view));
  ({ov:vOv,an:vAn,pe:vPe,ac:vAc,roi:vRoi,bm:vBm,id:vId,st:vSt})[st.view]();
  savePrefs();}
function showApp(){$('#empty').hidden=true;$('#tabs').hidden=false;$('#yearWrap').hidden=false;$('#exportWrap').hidden=false}
function showEmpty(){killCharts();$('#empty').hidden=false;$('#tabs').hidden=true;$('#yearWrap').hidden=true;$('#exportWrap').hidden=true;$$('.view').forEach(v=>{v.classList.remove('on');v.innerHTML=''});$('#banner').hidden=true;$('#subtitle').textContent='–';applyLang()}
function go(v){st.view=v;history.replaceState(null,'','#'+v);render();window.scrollTo({top:0})}

/* ---------- file import ---------- */
const MAN_HDR={'id':'id','datum podani':'date','cas':'time','nazev napadu':'title','predkladatel / tym':'names','lokace':'loc','oblasti zamereni':'focus','sebehodnoceni':'self','rozhodnuti ttz':'ttz',
 'kategorie tt':'cat','prioritni tema (koeficient)':'theme','odmena faze i (kc)':'rew1','vycisleny prinos (kc/rok)':'sav','odmena faze ii (kc)':'rew2','realizator':'resp','zrealizovano?':'done',
 'datum realizace':'ddate','foto/video (ano/ne)':'photo','co a kde zlepsujete?':'co','proc je treba situaci resit?':'proc','jak provest zmenu?':'jak','naklady realizace (kc)':'cost','zdroj':'zdroj','poznamka':'note','vyrobni oblast':'area'};
const iso=d=>{if(d===null)return '';const x=new Date(d*DAY);return x.toISOString().slice(0,10)};
const hhmm=f=>{if(f===null)return '';const s=Math.round(f*86400);return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}`};
function aoa(ws){return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:false})}
async function handleFiles(files){for(const f of files){try{
  if(/\.json$/i.test(f.name)){const o=JSON.parse(await f.text());importSettings(o);continue}
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
  if(wb.Sheets['Export POKA']){importWorkbook(wb,f.name);continue}
  let found=null;for(const n of wb.SheetNames){const a=aoa(wb.Sheets[n]);const hi=a.findIndex(isExportHeader);if(hi>=0){found={hdr:a[hi].map(x=>x===null?'':String(x)),rows:a.slice(hi+1)};break}}
  if(!found){toast(t('noExport'));continue}
  await setExport(found,f.name);toast(t('loaded')(f.name,st.data.ideas.length));
 }catch(e){console.error(e);toast(t('readErr'))}}}
async function setExport(found,name){st.demo=false;st.exp={hdr:found.hdr,rows:found.rows,file:name,at:Date.now()};await idbSet('export',st.exp);showApp();recompute()}
function importSettings(o){const S=Object.assign(structuredClone(DEFAULTS),o.settings||o);st.S=S;saveSettings();if(st.exp||st.demo)recompute();toast(t('settingsLoaded'))}
async function importWorkbook(wb,name){
  const S=structuredClone(st.S||DEFAULTS);const get=(sh,a)=>{const w=wb.Sheets[sh];const c=w&&w[a];return c?c.v:null};
  const ex=aoa(wb.Sheets['Export POKA']);const hi=ex.findIndex(isExportHeader);
  // doplňkové nápady
  const mn=wb.Sheets['Doplňkové nápady'];S.manual=[];if(mn){const a=aoa(mn);const h=a.findIndex(r=>r&&r.some(c=>strip(c)==='id'));if(h>=0){const keys=a[h].map(c=>MAN_HDR[strip(c)]);
    for(const r of a.slice(h+1)){if(!r||clean(r[0])===null)continue;const o={};keys.forEach((k,j)=>{if(!k)return;let v=clean(r[j]);if(v===null)return;if(k==='date'||k==='ddate')v=iso(dayOf(v));if(k==='time')v=hhmm(timeOf(v));o[k]=v});S.manual.push(o)}}}
  const kr=wb.Sheets['Korekce'];S.kor=[];if(kr){const a=aoa(kr);const h=a.findIndex(r=>r&&strip(r[0]).startsWith('id'));for(const r of a.slice(h+1)){if(!r||clean(r[0])===null)continue;
    S.kor.push({id:r[0],phase:clean(r[1])||'',area:clean(r[2])||'',rew1:num(r[3])??'',sav:num(r[4])??'',note:clean(r[5])||''})}}
  const cs=wb.Sheets['Číselníky'];if(cs){const a=aoa(cs);const h=a.findIndex(r=>r&&strip(r[0]).startsWith('varianta'));const nm=[],am=[];
    for(const r of a.slice(h+1)){if(!r)continue;if(clean(r[0])&&clean(r[1]))nm.push([String(r[0]),String(r[1])]);if(clean(r[3])&&clean(r[4])&&!String(r[3]).startsWith('Lokace bez'))am.push([String(r[3]),String(r[4])])}
    if(nm.length)S.nameMap=nm;if(am.length)S.areaMap=am;}
  const v=(x,d)=>x===null||x===undefined||x===''?d:x;
  S.charity=+v(get('Metodika','C6'),S.charity);S.orgMult=+v(get('Metodika','C7'),S.orgMult);S.plant=String(v(get('Metodika','C9'),S.plant));
  S.reportDate='';
  S.headcount=+v(get('Benchmark','C6'),S.headcount);S.fx=+v(get('Benchmark','C7'),S.fx);
  const n=wb.Sheets['Návratnost'];if(n){const a=aoa(n);let sec='';for(const r of a){if(!r)continue;const b=strip(r[1]);if(b.startsWith('c  odhad'))sec='C';if(b.startsWith('d  model'))sec='D';if(b.startsWith('e  kontrola'))sec='E';
    if(b.startsWith('oceneni a akce'))S.costs.events=+v(r[2],0);if(b.startsWith('hodiny technickeho'))S.costs.hours=+v(r[2],0);if(b.startsWith('sazba hodiny'))S.costs.rate=+v(r[2],0);if(b.startsWith('dalsi naklady'))S.costs.extra=+v(r[2],0);
    const cat=CATS.find(c=>strip(c)===b);if(cat&&sec==='C'&&typeof r[3]==='number')S.scenario[cat]=r[3];if(cat&&sec==='D'&&typeof r[2]==='number')S.bases[cat]=r[2];}}
  st.S=S;saveSettings();
  await setExport({hdr:ex[hi].map(x=>x===null?'':String(x)),rows:ex.slice(hi+1)},name);
  toast(t('wbLoaded')(cnt(st.data.ideas,i=>i.src==='E'),S.manual.length,S.kor.length));
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function exportSettings(){download(new Blob([JSON.stringify({app:'idea-management',version:1,saved:new Date().toISOString(),settings:st.S},null,1)],{type:'application/json'}),`idea-management-nastaveni-${iso(Math.floor(Date.now()/DAY))}.json`)}
