/* =========================================================
   Idea management – exporty, ukázková data, start
   ========================================================= */
/* ---------- Excel export ---------- */
function exportXlsx(){const sel=selIdeas(),all=st.data.ideas,M=metrics(sel,all,st.data.rep,st.S);const wb=XLSX.utils.book_new();
  const cz=st.lang!=='en';const money=v=>v===null||v===undefined?'':Math.round((cz?v:v/fx())*100)/100;const cu=cz?'Kč':'€';
  const K=t('k');
  const kp=[[t('tKpi'),scopeTxt()],[K.total,M.total],[K.people,M.people],[T[st.lang].fun[2],M.evald],[t('hAppr'),M.appr],[K.appr,M.apprRate],[K.real,M.real],[K.realRate,M.realRate],[K.wait,M.waiting],[t('ph').draft,M.drafts],
    [`${K.rew} (${cu})`,money(M.rewards)],[`${K.sav} (${cu})`,money(M.savings)],[K.roi,M.roi],[K.bozp,M.bozpRate],[K.old,M.old90],[`${K.char} (${cu})`,money(M.chTot)],[`${t('cst')[9]} (${cu})`,money(M.cost)]];
  const s0=XLSX.utils.aoa_to_sheet(kp);s0['!cols']=[{wch:38},{wch:18}];XLSX.utils.book_append_sheet(wb,s0,t('xlsKpi'));
  const H=[t('hId'),t('hDate'),t('hYear'),t('hTitle'),t('hSub'),t('dTeam'),t('dArea'),t('dPlace'),t('dFocus'),t('dSelf'),t('dCat'),t('dTheme'),'Koef',`${t('dRew1')} (${cu})`,`${t('dRew2')} (${cu})`,`${t('dSav')} (${cu})`,`${t('dCost')} (${cu})`,t('dTtz'),t('dReal'),t('hPhase'),t('dDone'),t('dLead'),t('dAge'),t('dPhoto'),t('dSrc'),t('dNote'),t('dCo')];
  const rows=all.map(i=>[i.id,iso(i.date),i.year,i.title,i.who,i.team,aL(i.area),i.place,i.focusTxt,i.self||'',i.cat||'',i.theme||'',i.coef??'',money(i.rew1),money(i.rew2),money(i.sav),money(i.cost),i.ttz||'',i.realizer||'',phL(i.phase),i.ddate!==null?iso(i.ddate):'',i.lead??'',i.age??'',i.photo?t('yes'):t('no'),i.src==='E'?'POKA':i.source,i.note,i.co||'']);
  const s1=XLSX.utils.aoa_to_sheet([H,...rows]);s1['!cols']=H.map((h,k)=>({wch:[3,25,26].includes(k)?50:k===4||k===5?24:14}));s1['!autofilter']={ref:`A1:${XLSX.utils.encode_col(H.length-1)}${rows.length+1}`};XLSX.utils.book_append_sheet(wb,s1,t('xlsIdeas'));
  const open=all.filter(i=>['wait','appr','draft'].includes(i.phase)).sort((a,b)=>b.age-a.age);
  const s2=XLSX.utils.aoa_to_sheet([[t('hId'),t('hTitle'),t('hSub'),t('hArea'),t('hDate'),t('hAge'),t('hPhase'),t('hRealizer'),t('hStep')],...open.map(i=>[i.id,i.title,i.who,aL(i.area),iso(i.date),i.age,phL(i.phase),i.realizer||t('noReal'),stepOf(i)])]);
  s2['!cols']=[{wch:10},{wch:50},{wch:24},{wch:20},{wch:12},{wch:10},{wch:26},{wch:22},{wch:60}];XLSX.utils.book_append_sheet(wb,s2,t('xlsAction'));
  const P=people(sel,all);const s3=XLSX.utils.aoa_to_sheet([[t('hRank'),t('hWho'),`${t('hRewCum')} (${cu})`,`${t('hAvgIdea')} (${cu})`,t('hIdeas'),t('hTeam'),t('hAppr'),t('hReal'),t('hFirst'),t('hLast'),t('hLevel'),t('hMainArea'),t('hAllTime')],
    ...P.map(p=>[p.rank,p.who,money(p.rew),money(p.avg),p.n,p.team,p.appr,p.real,iso(p.first),iso(p.last),t('lvl')[level(p.rew)],aL(p.area),p.total])]);
  s3['!cols']=[{wch:5},{wch:26},{wch:14},{wch:12},{wch:8},{wch:8},{wch:10},{wch:12},{wch:12},{wch:12},{wch:14},{wch:22},{wch:12}];XLSX.utils.book_append_sheet(wb,s3,t('xlsPeople'));
  XLSX.writeFile(wb,`Idea_management_${st.S.plant}_${iso(st.data.rep)}.xlsx`);
}

/* ---------- PowerPoint export ---------- */
function chartImg(cfg,w=1400,h=700){const c=document.createElement('canvas');c.width=w;c.height=h;c.style.cssText=`position:fixed;left:-99999px;width:${w}px;height:${h}px`;document.body.appendChild(c);
  const ch=new Chart(c,{type:cfg.type,data:cfg.data,options:{...(cfg.options||{}),responsive:false,animation:false,devicePixelRatio:1}});
  const url=c.toDataURL('image/png');ch.destroy();c.remove();return url}
async function exportPptx(){toast(t('generating'));
  const prevTheme=document.documentElement.dataset.theme;document.documentElement.dataset.theme='light';chartBase();Chart.defaults.font.size=20;
  try{const sel=selIdeas(),all=st.data.ideas,M=metrics(sel,all,st.data.rep,st.S),P=people(sel,all);
  const p=new PptxGenJS();p.layout='LAYOUT_WIDE';const W=13.333,H=7.5,F='Arial',LOGO=$('.logo').src;
  const K=t('k'),KS=t('ks');const scope=scopeTxt().charAt(0).toUpperCase()+scopeTxt().slice(1);
  const head=(s,title)=>{s.background={color:'FFFFFF'};s.addShape(p.ShapeType.rect,{x:0,y:0,w:W,h:.12,fill:{color:'0099DE'},line:{color:'0099DE'}});
    s.addText(title,{x:.5,y:.3,w:9.5,h:.7,fontFace:F,fontSize:28,bold:true,color:'003778'});s.addImage({data:LOGO,x:W-3.0,y:.38,w:2.5,h:.6,sizing:{type:'contain',w:2.5,h:.6}});
    s.addText(`${scope} · ${t('subtitle')(st.S.plant,fD(st.data.rep))}`,{x:.5,y:H-.45,w:W-1,h:.3,fontFace:F,fontSize:10,color:'6E7F8E'})};
  // 1 title
  let s=p.addSlide();s.background={color:'0099DE'};s.addImage({data:LOGO,x:.6,y:.55,w:3.2,h:.77,sizing:{type:'contain',w:3.2,h:.77}});
  s.addShape(p.ShapeType.rect,{x:.45,y:.45,w:3.5,h:1,fill:{color:'FFFFFF'},line:{color:'FFFFFF'},rectRadius:.1});s.addImage({data:LOGO,x:.6,y:.56,w:3.2,h:.77,sizing:{type:'contain',w:3.2,h:.77}});
  s.addText(t('pptT'),{x:.6,y:2.4,w:11,h:1.2,fontFace:F,fontSize:48,bold:true,color:'FFFFFF'});
  s.addText(`Idea management · ${st.S.plant}`,{x:.6,y:3.6,w:11,h:.6,fontFace:F,fontSize:22,color:'FFFFFF'});
  s.addText(`${scope} · ${t('subtitle')(st.S.plant,fD(st.data.rep))}`,{x:.6,y:6.5,w:11,h:.4,fontFace:F,fontSize:14,color:'E5F5FC'});
  // 2 KPI
  s=p.addSlide();head(s,t('pptKpi'));
  const tiles=[[K.total,fN(M.total),KS.total(fN(M.sent),fN(M.drafts)),'0099DE'],[K.people,fN(M.people),KS.people(fN(M.ipp,1),fP(M.repShare)),'0099DE'],[K.appr,fP(M.apprRate),KS.appr(fN(M.appr),fN(M.evald)),'87C15F'],
    [K.realRate,fP(M.realRate),KS.realRate(fN(M.real),fN(M.appr),fP(div(M.real,M.sent))),'87C15F'],[K.rew,fM(M.rewards),KS.rew(fM(M.avgRew),fN(M.rewarded)),'FFD25C'],[K.sav,fM(M.savings),KS.sav(fN(M.savCnt),fM(M.savReal)),'004B46'],
    [K.roi,fX(M.roi),KS.roi(fX(M.roiEx)),'004B46'],[K.ytd,(M.ytdChg>=0?'+':'')+fP(M.ytdChg),KS.ytd(fN(M.ytd),fN(M.ytdPrev)),'F06E00'],[K.bozp,fP(M.bozpRate),KS.bozp(fN(M.bozpReal),fN(M.bozpAppr),fP(M.nbozpRate)),'F06E00'],
    [K.wait,fN(M.waiting),KS.wait(fN(M.inImpl)),'F06E00'],[K.old,fN(M.old90),KS.old(fN(M.age)),'F06E00'],[K.char,fM(M.chTot),KS.char(fM(M.chDed),fM(M.chFirm)),'87C15F']];
  tiles.forEach((k,ix)=>{const c=ix%4,r=Math.floor(ix/4),x=.5+c*3.1,y=1.3+r*1.85;s.addShape(p.ShapeType.rect,{x,y,w:2.95,h:1.7,fill:{color:'F3F6F8'},line:{color:'F3F6F8'}});
    s.addShape(p.ShapeType.rect,{x,y,w:2.95,h:.07,fill:{color:k[3]},line:{color:k[3]}});
    s.addText(k[0].toUpperCase(),{x:x+.15,y:y+.15,w:2.7,h:.3,fontFace:F,fontSize:10,bold:true,color:'6E7F8E'});
    s.addText(k[1],{x:x+.15,y:y+.45,w:2.7,h:.6,fontFace:F,fontSize:26,bold:true,color:'003778',fit:'shrink'});
    s.addText(k[2],{x:x+.15,y:y+1.05,w:2.7,h:.55,fontFace:F,fontSize:10,color:'4A5D70',valign:'top'})});
  // 3 trend + findings
  s=p.addSlide();head(s,t('pptTrend'));const mc=cfgMonthly();if(mc)s.addImage({data:chartImg(mc,1500,800),x:.5,y:1.25,w:7.6,h:4.05});
  s.addText(t('chMonthly'),{x:.5,y:5.35,w:7.6,h:.3,fontFace:F,fontSize:11,color:'6E7F8E'});
  const fi=[t('f1')(fN(M.people),fP(M.repShare)),t('f2')(fP(M.bozpShare),fP(M.bozpRate)),t('f3')(fM(M.savings),fM(M.rewards),fP(div(M.savMax,M.savings))),t('f5')(fN(M.inImpl),fN(M.noRealizer)),t('f7')(fN(M.ytd),fN(M.ytdPrev),(M.ytdChg>=0?'+':'')+fP(M.ytdChg))];
  s.addText(fi.map(x=>({text:x,options:{bullet:true,breakLine:true}})),{x:8.4,y:1.25,w:4.5,h:4.4,fontFace:F,fontSize:13,color:'0E2A47',valign:'top',paraSpaceAfter:6});
  s.addText(t('reco').replace(/<[^>]+>/g,''),{x:.5,y:5.8,w:12.3,h:1,fontFace:F,fontSize:12,color:'003778',fill:{color:'E5F5FC'},margin:8});
  // 4 mix
  s=p.addSlide();head(s,t('pptMix'));
  s.addImage({data:chartImg(cfgPhase(M),1000,700),x:.5,y:1.3,w:6,h:4.2});s.addText(t('chPhase'),{x:.5,y:5.55,w:6,h:.3,fontFace:F,fontSize:12,bold:true,color:'003778'});
  s.addImage({data:chartImg(cfgFocus(sel),1000,700),x:6.9,y:1.3,w:6,h:4.2});s.addText(t('chFocus'),{x:6.9,y:5.55,w:6,h:.3,fontFace:F,fontSize:12,bold:true,color:'003778'});
  // 5 people
  s=p.addSlide();head(s,t('pptPeople'));
  s.addImage({data:chartImg(cfgTop(P),1000,800),x:.5,y:1.3,w:6,h:4.8});s.addText(t('chTop'),{x:.5,y:6.15,w:6,h:.3,fontFace:F,fontSize:12,bold:true,color:'003778'});
  s.addImage({data:chartImg(cfgReal(sel),1000,800),x:6.9,y:1.3,w:6,h:4.8});s.addText(t('chReal'),{x:6.9,y:6.15,w:6,h:.3,fontFace:F,fontSize:12,bold:true,color:'003778'});
  // 6 ROI
  s=p.addSlide();head(s,t('pptRoi'));const cs=t('cst');
  const rr=[[cs[0],fM(M.rew1)],[cs[1],fM(M.rew2)],[cs[2],fM(M.chDed)],[cs[3],fM(M.chFirm)],[cs[4],fM(M.costData)],[cs[5],fM(+st.S.costs.events||0)],[`${cs[6]} × ${cs[7]}`,fM((+st.S.costs.hours||0)*(+st.S.costs.rate||0))],[cs[8],fM(+st.S.costs.extra||0)],[cs[9],fM(M.cost)]];
  s.addTable(rr.map((r,ix)=>[{text:r[0],options:{bold:ix===8}},{text:r[1],options:{align:'right',bold:ix===8}}]),{x:.5,y:1.3,w:6.4,colW:[4.6,1.8],fontFace:F,fontSize:12,color:'0E2A47',border:{type:'solid',color:'E1E7EB',pt:.75},fill:{color:'FFFFFF'}});
  [[t('roiMain'),fX(M.roi),'004B46'],[t('roiEx'),fX(M.roiEx),'004B46'],[t('roiBE'),fM(M.breakeven),'F06E00'],[K.char,fM(M.chTot),'87C15F']].forEach((k,ix)=>{const y=1.3+ix*1.3;
    s.addShape(p.ShapeType.rect,{x:7.5,y,w:5.3,h:1.15,fill:{color:'F3F6F8'},line:{color:'F3F6F8'}});s.addShape(p.ShapeType.rect,{x:7.5,y,w:.08,h:1.15,fill:{color:k[2]},line:{color:k[2]}});
    s.addText(k[0],{x:7.75,y:y+.1,w:5,h:.35,fontFace:F,fontSize:12,color:'4A5D70'});s.addText(k[1],{x:7.75,y:y+.42,w:5,h:.6,fontFace:F,fontSize:26,bold:true,color:'003778'})});
  // 7 action list
  s=p.addSlide();head(s,t('pptAction'));const op=all.filter(i=>['wait','appr','draft'].includes(i.phase)).sort((a,b)=>b.age-a.age).slice(0,12);
  s.addTable([[t('hId'),t('hTitle'),t('hSub'),t('hAge'),t('hPhase'),t('hRealizer')].map(h=>({text:h,options:{bold:true,color:'FFFFFF',fill:{color:'003778'}}})),
    ...op.map(i=>[String(i.id),i.title,i.who,{text:fN(i.age),options:{align:'right',color:i.age>90?'B84F00':'0E2A47',bold:i.age>90}},phL(i.phase),i.realizer||t('noReal')])],
    {x:.5,y:1.25,w:12.3,colW:[.9,5.2,2.2,1,1.8,1.2],fontFace:F,fontSize:10,color:'0E2A47',border:{type:'solid',color:'E1E7EB',pt:.5},autoPage:false});
  // 8 benchmark
  const B=bench(all,st.data.rep,st.S);s=p.addSlide();head(s,t('pptBench'));
  const bv=[[fN(B.prev.ideas),fN(B.cur.ideas),'321'],[fP(B.prev.part),fP(B.cur.part),fP(.29)],[fP(B.prev.pos),fP(B.cur.pos),fP(.43)],[fP(B.prev.conf),fP(B.cur.conf),fP(.43)],[fN(B.prev.lead),fN(B.cur.lead),'106'],[fE(B.prev.ben),fE(B.cur.ben),fE(281)],[fE(B.prev.benEx),fE(B.cur.benEx),fE(281)],[fE(B.prev.med),fE(B.cur.med),fE(4353)],[fE(B.prev.rew),fE(B.cur.rew),fE(75)]];
  s.addTable([[t('hInd'),`Krupka ${B.y-1}`,`Krupka ${B.y}`,t('hBench')].map(h=>({text:h,options:{bold:true,color:'FFFFFF',fill:{color:'003778'}}})),...t('bmRows').map((l,ix)=>[l,...bv[ix].map(v=>({text:v,options:{align:'right'}}))])],
    {x:.5,y:1.3,w:12.3,colW:[7.2,1.7,1.7,1.7],fontFace:F,fontSize:12,color:'0E2A47',border:{type:'solid',color:'E1E7EB',pt:.5}});
  await p.writeFile({fileName:`Idea_management_${st.S.plant}_${iso(st.data.rep)}.pptx`});
  }finally{Chart.defaults.font.size=12;if(prevTheme)document.documentElement.dataset.theme=prevTheme;else delete document.documentElement.dataset.theme;render()}
}
function doPrint(){const v=st.view;killCharts();chartBase();
  for(const k of ['ov','an','pe','ac','roi','bm']){$('#v-'+k).classList.add('keep');({ov:vOv,an:vAn,pe:vPe,ac:vAc,roi:vRoi,bm:vBm})[k]()}
  setTimeout(()=>{window.print();$$('.view').forEach(x=>x.classList.remove('keep'));st.view=v;render()},700)}

/* ---------- ukázková data (smyšlená) ---------- */
function demoExport(){let seed=42;const rnd=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296;const pick=a=>a[Math.floor(rnd()*a.length)];
  const names=['Jan Novák','Petra Svobodová','Martin Dvořák','Lucie Černá','Tomáš Procházka','Kateřina Kučerová','Pavel Veselý','Jana Horáková','Jiří Němec','Eva Marková','Lukáš Pokorný','Veronika Pospíšilová',
   'David Hájek','Markéta Jelínková','Ondřej Král','Tereza Růžičková','Michal Beneš','Hana Fialová','Roman Sedláček','Zuzana Doležalová','Petr Zeman','Monika Kolářová','Radek Navrátil','Ivana Čermáková'];
  const weights=names.map((n,i)=>i<5?6:i<10?3:1);const pw=()=>{let r=rnd()*weights.reduce((a,b)=>a+b),i=0;while((r-=weights[i])>0)i++;return names[i]};
  const titles=['Zábradlí u schodiště k zásobníku','Lepší osvětlení u balicí linky','Úprava krytu dopravníku','Značení únikových cest','Držák na ruční skener','Odsávání prachu u řezačky','Stojan na palety u expedice',
   'Snížení spotřeby stlačeného vzduchu','Automatické vypínání osvětlení skladu','Úprava stolu pro ergonomii','Nový vozík na role fólie','Kontrolní šablona pro rozměry','Zkrácení přestavby linky','Přeznačení regálů ve skladu',
   'Ochranná síť u míchačky','Rekuperace tepla z pece','Kamera na kontrolu etiket','Úprava nájezdové rampy','Sběrná nádoba na odřezky','Signalizace plného zásobníku','Protiskluzová podlaha u vrat','Ohřev vody ze solárního panelu',
   'Optimalizace trasy vysokozdvižného vozíku','Úprava formuláře pro směnu','Tabule standardů na pracovišti','Snížení zmetkovitosti při řezu','Opěrka pro výměnu nožů','Úspora energie u kompresoru'];
  const locs=['KK_100|Kmenárna|Dávkování','KK_120|Tavicí pec|Zóna A','KK_200|Linka 1|Vytvrzovací komora','KK_210|Linka 1|Řezání','KK_250|Balení|Balicí linka','KK_300|Foukaná izolace|Plnění','KK_400|Recyklace|Drtič','KK_700|Sklad|Expedice','Laboratoř','Krupka'];
  const focusO=[['Zdravá a bezpečná práce',.55],['Kvalita a reklamace',.25],['Energie a účinnost',.12],['MUDA',.22],['Scrap',.08],['Jiné',.06]];
  const themes=['Zdravá a bezpečná práce (1,5)','Kvalita a reklamace (1,2)','MUDA (1,0)','Energie a účinnost (1,3)','Scrap (1,2)'];
  const real=['Jaroslav Malý','Simona Kopecká','Filip Šimek','Alena Urbanová','Vladimír Bartoš'];
  const H=['Completion ID','Title','Author','status','Created Date','Created Time','Submitted Date','Location Name','Location Plant','Jméno a příjmení (ID 501)','Vyberte (ID 85)','Co a kde zlepšujete? (ID 88)',
   'Doplňte fotografii, video... (ID 94)','do které kategorie byste svůj nápad zařadil? (ID 97)','Rozhodnutí TTZ (ID 513)','Vyplňuje technický tým! (ID 496)','Prioritní téma (posilující koeficient) (ID 503)',
   'Odměna FÁZE I (ID 504)','Vyplňuje technický tým (ID 498)','Vyplňuje technický tým (ID 510)','Odpovědný za realizaci (ID 507)','Zrealizováno? (ID 511)','Datum dokončené realizace  a ověření výsledků (ID 508)'];
  const today=Math.floor(Date.now()/DAY),start=today-840,rows=[];const isoD=d=>new Date(d*DAY).toISOString().slice(0,10);
  for(let k=0;k<150;k++){const d=Math.floor(start+rnd()*(today-start)),age=today-d,who=pw();const f=focusO.filter(x=>rnd()<x[1]).map(x=>x[0]);if(!f.length)f.push('Zdravá a bezpečná práce');
    const team=rnd()<.25?`${who}, ${pick(names)}`:who;const self=pick(['ZRALÉ OVOCE','ZRALÉ OVOCE','VELKÝ PROJEKT','DIAMANT']);
    let status='Dokončeno',ttz=null,cat=null,theme=null,rew=null,sav=null,resp=null,done=null,dd=null;
    const r=rnd();if(r<.04&&age<200)status='Akce probíhá';else if(age>45||r>.6){
      if(rnd()<.12){ttz='ZAMÍTNUTO';cat='NEZLEPŠOVÁK'}else{ttz=rnd()<.6?'SCHVÁLENO':null;cat=rnd()<.7?'ZRALÉ OVOCE':rnd()<.8?'VELKÝ PROJEKT':'DIAMANT';theme=pick(themes);
        const co=parseFloat(theme.match(/\(([\d,]+)\)/)[1].replace(',','.'));rew=Math.round({'ZRALÉ OVOCE':850,'VELKÝ PROJEKT':2550,'DIAMANT':5100}[cat]*co*(rnd()<.85?1:1.5));
        resp=rnd()<.8?pick(real):null;if(rnd()<.35&&age>60){done='ANO';dd=isoD(Math.min(today,d+20+Math.floor(rnd()*160)))}
        if(rnd()<.12)sav=Math.round((cat==='DIAMANT'?250000:cat==='VELKÝ PROJEKT'?80000:20000)*(.4+rnd()*1.6)/100)*100;}}
    rows.push([90000+k,pick(titles),who,status,isoD(d),`${String(6+Math.floor(rnd()*16)).padStart(2,'0')}:${String(Math.floor(rnd()*60)).padStart(2,'0')}:00`,isoD(Math.min(today,d+Math.floor(rnd()*90))),pick(locs),'KK_Krupka',team,f.join(', '),
      'Popis zlepšení (ukázková data).',rnd()<.6?'Picture: ukázka':null,self,ttz,cat,theme,rew,sav,null,resp,done,dd]);}
  return {hdr:H,rows};
}
function startDemo(){st.demo=true;st.S=structuredClone(DEFAULTS);st.exp={...demoExport(),file:'ukázková data',at:Date.now()};st.year=null;showApp();recompute();}

/* ---------- start ---------- */
function setTheme(th){if(th)document.documentElement.dataset.theme=th;else delete document.documentElement.dataset.theme;savePrefs()}
async function init(){
  const pr=loadPrefs();st.lang=pr.lang==='en'?'en':'cs';if(pr.theme)document.documentElement.dataset.theme=pr.theme;
  const hv=location.hash.replace('#','');st.view=['ov','an','pe','ac','roi','bm','id','st'].includes(hv)?hv:(pr.view||'ov');st.year=pr.year??null;
  st.S=loadSettings();applyLang();
  $('#upBtn').onclick=$('#upBtn2').onclick=()=>$('#fileIn').click();$('#drop').onclick=e=>{if(e.target.closest('button'))return;$('#fileIn').click()};
  $('#drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#fileIn').click()}};
  $('#fileIn').onchange=e=>{handleFiles([...e.target.files]);e.target.value=''};
  $('#demoBtn').onclick=startDemo;
  $$('.tab').forEach(b=>b.onclick=()=>go(b.dataset.v));
  $('#tabs').onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;const tabs=$$('.tab');const i=tabs.findIndex(x=>x.dataset.v===st.view);const n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];go(n.dataset.v);n.focus()};
  $('#yearSel').onchange=e=>{st.year=e.target.value==='all'?'all':+e.target.value;render()};
  $$('.seg.lang button').forEach(b=>b.onclick=()=>{st.lang=b.dataset.lang;if(st.data){recompute()}else{applyLang();savePrefs()}});
  $('#themeBtn').onclick=()=>{const d=blk();setTheme(d?'light':'dark');if(st.data)render()};
  $('#exportBtn').onclick=e=>{e.stopPropagation();const m=$('#exportMenu');m.hidden=!m.hidden;$('#exportBtn').setAttribute('aria-expanded',String(!m.hidden))};
  document.addEventListener('click',e=>{if(!e.target.closest('.menuwrap'))$('#exportMenu').hidden=true;
    const row=e.target.closest('tr.click[data-id]');if(row&&!e.target.closest('button,input,select,a'))openIdea(row.dataset.id);
    const g=e.target.closest('[data-go]');if(g)go(g.dataset.go);if(e.target.closest('[data-close]'))closeDrawer()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();$('#exportMenu').hidden=true}});
  $$('#exportMenu button').forEach(b=>b.onclick=async()=>{$('#exportMenu').hidden=true;try{if(b.dataset.act==='wb')await exportWorkbook();else if(b.dataset.act==='xlsx')exportXlsx();else if(b.dataset.act==='pptx')await exportPptx();else doPrint()}catch(e){console.error(e);toast(t('readErr'))}});
  let dc=0;window.addEventListener('dragenter',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){dc++;$('#dropover').hidden=false}});
  window.addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('#dropover').hidden=true}});window.addEventListener('dragover',e=>e.preventDefault());
  window.addEventListener('drop',e=>{e.preventDefault();dc=0;$('#dropover').hidden=true;if(e.dataTransfer.files.length)handleFiles([...e.dataTransfer.files])});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(st.data&&!document.documentElement.dataset.theme)render()});
  const ex=await idbGet('export');
  if(ex&&ex.rows){st.exp=ex;showApp();recompute()}else showEmpty();
}
init();
