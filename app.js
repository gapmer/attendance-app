/* global CONFIG */
(() => {
  const DEFAULT_CLASSES = [
    {name:'อ.1', male:25, female:25},{name:'อ.2', male:25, female:25},{name:'อ.3', male:25, female:25},
    {name:'ป.1/1', male:25, female:25},{name:'ป.1/2', male:25, female:25},
    {name:'ป.2/1', male:25, female:25},{name:'ป.2/2', male:25, female:25},
    {name:'ป.3/1', male:25, female:25},{name:'ป.3/2', male:25, female:25},
    {name:'ป.4/1', male:25, female:25},{name:'ป.4/2', male:25, female:25},
    {name:'ป.5/1', male:25, female:25},{name:'ป.5/2', male:25, female:25},
    {name:'ป.6/1', male:25, female:25},{name:'ป.6/2', male:25, female:25},
    {name:'ม.1/1', male:25, female:25},{name:'ม.1/2', male:25, female:25},
    {name:'ม.2/1', male:25, female:25},{name:'ม.2/2', male:25, female:25},
    {name:'ม.3/1', male:25, female:25},{name:'ม.3/2', male:25, female:25},
  ];
  let classes = JSON.parse(localStorage.getItem('ks_classes')||'null') || DEFAULT_CLASSES.slice();
  const el = (id) => document.getElementById(id);
  const subtitle = el('subtitle'), dayPicker=el('dayPicker'), weekPicker=el('weekPicker'), monthPicker=el('monthPicker'), tbody=el('tbody');

  // Buttons
  el('btnPrint').addEventListener('click', () => window.print());
  el('btnReset').addEventListener('click', resetAll);
  el('btnExport').addEventListener('click', exportAll);
  el('fileImport').addEventListener('change', importAll);
  el('btnSaveLocal').addEventListener('click', saveLocal);
  el('btnLoadLocal').addEventListener('click', loadLocal);
  el('btnAddClass').addEventListener('click', () => { classes.push({name:'ชั้นใหม่', male:0, female:0}); renderClassConfig(); buildTable(); });
  el('btnRestoreDefault').addEventListener('click', () => { if(confirm('กู้ค่ามาตรฐานรายชั้น?')){ classes = DEFAULT_CLASSES.slice(); renderClassConfig(); buildTable(); }});
  el('btnSync').addEventListener('click', syncToSheet);
  el('btnHealth').addEventListener('click', checkHealth);

  function setMode(mode){
    document.documentElement.setAttribute('data-mode', mode);
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('chip-active'));
    if(mode==='auto') el('btnModeAuto').classList.add('chip-active');
    if(mode==='mobile') el('btnModeMobile').classList.add('chip-active');
    if(mode==='desktop') el('btnModeDesktop').classList.add('chip-active');
  }
  el('btnModeAuto').addEventListener('click', ()=>setMode('auto'));
  el('btnModeMobile').addEventListener('click', ()=>setMode('mobile'));
  el('btnModeDesktop').addEventListener('click', ()=>setMode('desktop'));

  document.querySelectorAll('input[name="rangeType"]').forEach(r => r.addEventListener('change', (e)=>switchRange(e.target.value)));
  ['day','week','month','preparedBy','academicYear','term','note'].forEach(id => { const node = el(id); if(node) node.addEventListener('input', formatHeader); });

  function toThaiDate(iso){ const d=new Date(iso); return d.toLocaleDateString('th-TH',{day:'2-digit',month:'2-digit',year:'numeric'}); }
  function thaiMonth(ym){ const [y,m]=ym.split('-').map(x=>parseInt(x,10)); const date=new Date(y,m-1,1); return date.toLocaleDateString('th-TH',{month:'long',year:'numeric'}); }
  function weekRange(weekStr){ const [y,wpart]=weekStr.split('-W'); const yNum=+y, wNum=+wpart; let simple=new Date(yNum,0,1+(wNum-1)*7); let dow=simple.getDay(); let s=new Date(simple); if(dow<=4) s.setDate(simple.getDate()-(dow||7)+1); else s.setDate(simple.getDate()+8-dow); let e=new Date(s); e.setDate(s.getDate()+6); return {start:s.toISOString().slice(0,10), end:e.toISOString().slice(0,10)}; }
  function getKey(){ return 'ks_att_'+(el('day').value || el('week').value || el('month').value || 'unspecified'); }
  function getAtt(name){ const map = JSON.parse(localStorage.getItem(getKey())||'{}'); return map[name] || {m:0,f:0}; }
  function setAtt(name, sex, val){
    const key = getKey(); const map = JSON.parse(localStorage.getItem(key)||'{}'); const rec = map[name] || {m:0,f:0};
    const full = classes.find(x=>x.name===name); let v=Math.max(0, parseInt(val||0));
    if(full){ if(sex==='m') v=Math.min(v, full.male); if(sex==='f') v=Math.min(v, full.female); }
    rec[sex]=v; map[name]=rec; localStorage.setItem(key, JSON.stringify(map)); recalc();
  }
  function calcRow(fullM, fullF, attM, attF){
    fullM=Math.max(0,+fullM|0); fullF=Math.max(0,+fullF|0); attM=Math.max(0,+attM|0); attF=Math.max(0,+attF|0);
    attM=Math.min(attM, fullM); attF=Math.min(attF, fullF);
    const fullT=fullM+fullF, attT=attM+attF, absM=Math.max(0,fullM-attM), absF=Math.max(0,fullF-attF), absT=absM+absF;
    const pct=fullT?(attT/fullT)*100:0; return {fullM,fullF,fullT,attM,attF,attT,absM,absF,absT,pct:+pct.toFixed(2)};
  }
  function renderClassConfig(){
    const host=el('classConfig'); host.innerHTML='';
    classes.forEach((c,idx)=>{
      const div=document.createElement('div'); div.className="border border-slate-200 rounded-xl p-3";
      div.innerHTML=`
        <label class="lbl">ชั้นเรียน</label>
        <input class="inp" type="text" value="${c.name}" oninput="window.__app.classes[${idx}].name=this.value; window.__app.buildTable();">
        <div class="grid grid-cols-2 gap-2 pt-2">
          <div><label class="lbl">จำนวนเต็ม (ชาย)</label><input class="inp" type="number" min="0" value="${c.male}" oninput="window.__app.classes[${idx}].male=parseInt(this.value||0); window.__app.buildTable();"></div>
          <div><label class="lbl">จำนวนเต็ม (หญิง)</label><input class="inp" type="number" min="0" value="${c.female}" oninput="window.__app.classes[${idx}].female=parseInt(this.value||0); window.__app.buildTable();"></div>
        </div>
        <div class="pt-2 text-right"><button class="btn-ghost" onclick="window.__app.removeClass(${idx})">ลบ</button></div>`;
      host.appendChild(div);
    });
  }
  function removeClass(i){ classes.splice(i,1); renderClassConfig(); buildTable(); }
  function buildTable(){
    const tbody=el('tbody'); tbody.innerHTML='';
    classes.forEach((c,idx)=>{
      const att=getAtt(c.name); const tr=document.createElement('tr');
      tr.innerHTML=`
        <td class="td">${c.name}</td>
        <td class="td right">${c.male}</td>
        <td class="td right">${c.female}</td>
        <td class="td right">${c.male + c.female}</td>
        <td class="td right"><input class="inp w-24" type="number" min="0" value="${att.m}" oninput="window.__app.setAtt('${c.name}','m',this.value)"></td>
        <td class="td right"><input class="inp w-24" type="number" min="0" value="${att.f}" oninput="window.__app.setAtt('${c.name}','f',this.value)"></td>
        <td class="td right" id="attT_${idx}">0</td>
        <td class="td right" id="absM_${idx}">0</td>
        <td class="td right" id="absF_${idx}">0</td>
        <td class="td right" id="absT_${idx}">0</td>
        <td class="td center" id="pct_${idx}">0.00</td>`;
      tbody.appendChild(tr);
    }); recalc();
  }
  function recalc(){
    let tFullM=0,tFullF=0,tAttM=0,tAttF=0;
    classes.forEach((c,idx)=>{
      const a=getAtt(c.name); const row=calcRow(c.male,c.female,a.m,a.f);
      tFullM+=c.male; tFullF+=c.female; tAttM+=row.attM; tAttF+=row.attF;
      el('attT_'+idx).textContent=row.attT; el('absM_'+idx).textContent=row.absM; el('absF_'+idx).textContent=row.absF; el('absT_'+idx).textContent=row.absT; el('pct_'+idx).textContent=row.pct.toFixed(2);
    });
    const tFullT=tFullM+tFullF, tAttT=tAttM+tAttF, tAbsM=Math.max(0,tFullM-tAttM), tAbsF=Math.max(0,tFullF-tAttF), tAbsT=tAbsM+tAbsF, tPct=(tAttT/(tFullT||1))*100;
    el('tFullM').textContent=tFullM; el('tFullF').textContent=tFullF; el('tFullT').textContent=tFullT; el('tAttM').textContent=tAttM; el('tAttF').textContent=tAttF; el('tAttT').textContent=tAttT; el('tAbsM').textContent=tAbsM; el('tAbsF').textContent=tAbsF; el('tAbsT').textContent=tAbsT; el('tPct').textContent=tPct.toFixed(2);
  }
  function switchRange(v){ dayPicker.classList.toggle('hidden', v!=='day'); weekPicker.classList.toggle('hidden', v!=='week'); monthPicker.classList.toggle('hidden', v!=='month'); formatHeader(); buildTable(); }
  function formatHeader(){
    const type=document.querySelector('input[name="rangeType"]:checked').value; let sub='';
    if(type==='day'){ const d=el('day').value; if(d) sub='วันที่ '+toThaiDate(d); }
    else if(type==='week'){ const w=el('week').value; if(w){ const {start,end}=weekRange(w); sub='สัปดาห์ '+w.split('W')[1]+' ('+toThaiDate(start)+' – '+toThaiDate(end)+')'; } }
    else{ const m=el('month').value; if(m) sub='เดือน '+thaiMonth(m); }
    subtitle.textContent=sub? sub+' • พิมพ์รายงานได้เป็นรายวัน รายสัปดาห์ และรายเดือน' : 'โรงเรียนบ้านหนองไทร • พิมพ์รายงานได้เป็นรายวัน รายสัปดาห์ และรายเดือน';
  }
  function saveLocal(){
    const data={ classes, academicYear:el('academicYear').value, term:el('term').value, preparedBy:el('preparedBy').value, note:el('note').value,
      rangeType:document.querySelector('input[name="rangeType"]:checked').value, day:el('day').value, week:el('week').value, month:el('month').value };
    localStorage.setItem('ks_settings', JSON.stringify(data)); localStorage.setItem('ks_classes', JSON.stringify(classes)); el('savedHint').textContent='บันทึกแล้ว'; setTimeout(()=>el('savedHint').textContent='',2000);
  }
  function loadLocal(){
    const d=JSON.parse(localStorage.getItem('ks_settings')||'null'); const cls=JSON.parse(localStorage.getItem('ks_classes')||'null');
    if(cls) classes=cls; renderClassConfig(); buildTable();
    if(!d){ formatHeader(); return; }
    el('academicYear').value=d.academicYear||''; el('term').value=d.term||'1'; el('preparedBy').value=d.preparedBy||''; el('note').value=d.note||''; el('day').value=d.day||''; el('week').value=d.week||''; el('month').value=d.month||'';
    if(d.rangeType){ document.querySelector('input[name="rangeType"][value="'+d.rangeType+'"]').checked=true; switchRange(d.rangeType); } formatHeader();
  }
  function resetAll(){ if(!confirm('ล้างข้อมูลทั้งหมดของช่วงที่เลือก?')) return; localStorage.removeItem(getKey()); document.querySelectorAll('#tbody input[type="number"]').forEach(i=>i.value=0); recalc(); }
  function exportAll(){ const all={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k&&k.startsWith('ks_')) all[k]=localStorage.getItem(k); } const blob=new Blob([JSON.stringify(all,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='attendance_export_'+new Date().toISOString().slice(0,10)+'.json'; a.click(); }
  function importAll(e){ const f=e.target.files&&e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=(ev)=>{ try{ const obj=JSON.parse(ev.target.result); Object.keys(obj).forEach(k=>{ if(k.startsWith('ks_')) localStorage.setItem(k,obj[k]); }); loadLocal(); alert('นำเข้าข้อมูลสำเร็จ'); }catch{ alert('ไฟล์ไม่ถูกต้อง'); } }; rd.readAsText(f); }
  async function syncToSheet(){
    if(!CONFIG || !CONFIG.WEB_APP_URL){ alert('ตั้งค่า WEB_APP_URL ใน config.js'); return; }
    const type=document.querySelector('input[name="rangeType"]:checked').value; const label= type==='day'?el('day').value: (type==='week'?el('week').value:el('month').value);
    const rows=classes.map(c=>{ const a=getAtt(c.name); const r=calcRow(c.male,c.female,a.m,a.f); return {className:c.name, fullM:c.male, fullF:c.female, fullT:r.fullT, attM:r.attM, attF:r.attF, attT:r.attT, absM:r.absM, absF:r.absF, absT:r.absT, pct:r.pct}; });
    const payload={sheetId:CONFIG.SHEET_ID,type,label,academicYear:el('academicYear').value,term:el('term').value,preparedBy:el('preparedBy').value,note:el('note').value,key:getKey(),entries:rows};
    try{ const res=await fetch(CONFIG.WEB_APP_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); const data=await res.json(); if(data&&data.ok){ alert('บันทึกขึ้น Google Sheet แล้ว (เริ่มแถว: '+data.startRow+')'); } else{ alert('เกิดปัญหา: '+JSON.stringify(data)); } }catch(err){ alert('เชื่อมต่อไม่ได้: '+err.message); }
  }
  async function checkHealth(){ if(!CONFIG || !CONFIG.WEB_APP_URL){ alert('ตั้งค่า WEB_APP_URL ใน config.js'); return; } const res=await fetch(CONFIG.WEB_APP_URL+'?ping=1'); const txt=await res.text(); alert('ตอบกลับ:\n'+txt.slice(0,200)); }
  (function init(){ const today=new Date().toISOString().slice(0,10); el('day').value=today; const year=new Date().getFullYear(); const month=String(new Date().getMonth()+1).padStart(2,'0'); el('month').value=year+'-'+month; const curr=new Date(); const onejan=new Date(curr.getFullYear(),0,1); const week=Math.ceil((((curr-onejan)/86400000)+onejan.getDay()+1)/7); el('week').value=year+'-W'+String(week).padStart(2,'0'); renderClassConfig(); buildTable(); formatHeader(); window.__app={ classes, buildTable, setAtt, removeClass }; runTests(); })();
  function runTests(){ const log=[]; let pass=0, fail=0; function t(n,f){ try{ f(); log.push('✔ '+n); pass++; }catch(e){ log.push('✘ '+n+' → '+e.message); fail++; } } function eq(a,b){ if(JSON.stringify(a)!==JSON.stringify(b)) throw new Error('expected '+JSON.stringify(b)+' got '+JSON.stringify(a)); }
    t('calcRow basic', ()=>{ eq(calcRow(10,10,8,9), {fullM:10,fullF:10,fullT:20,attM:8,attF:9,attT:17,absM:2,absF:1,absT:3,pct:85}); });
    t('calcRow clamp', ()=>{ eq(calcRow(5,5,8,10), {fullM:5,fullF:5,fullT:10,attM:5,attF:5,attT:10,absM:0,absF:0,absT:0,pct:100}); });
    t('calcRow zero full', ()=>{ eq(calcRow(0,0,0,0), {fullM:0,fullF:0,fullT:0,attM:0,attF:0,attT:0,absM:0,absF:0,absT:0,pct:0}); });
    document.getElementById('testLog').textContent=['ผ่าน '+pass+' • ไม่ผ่าน '+fail,'',...log].join('\n'); }
})();