(() => {
  const $ = (id)=>document.getElementById(id);

  const intro = document.getElementById('intro');
  function hideIntro(){
    if (!intro) return;
    intro.classList.add('hide');
    setTimeout(()=>{ try{ intro.remove(); }catch{} }, 650);
  }
  // Show intro only until first successful trigger of extraction
  try{
    if (localStorage.getItem('introSeen') === '1'){
      hideIntro();
    }
  }catch{}
  // Safety: allow dismiss by click/keyboard
  document.addEventListener('click', ()=> hideIntro(), { once:true });
  document.addEventListener('keydown', ()=> hideIntro(), { once:true });
const receiverName = $('receiverName');
  const receiverCode = $('receiverCode');
  const deputyName   = $('deputyName');
  const deputyCode   = $('deputyCode');

  const dropzone   = $('dropzone');
  const imageInput = $('imageInput');
  const progressBar= $('progressBar');
  const progressText=$('progressText');
  const previewCanvas = $('previewCanvas');
  const overlayCanvas = $('overlayCanvas');
  const toggleSelectBtn = $('toggleSelectBtn');
  const addSelectedBtn = $('addSelectedBtn');

  const textInput = $('textInput');
  const importTextBtn = $('importTextBtn');
  const clearTextBtn  = $('clearTextBtn');

  const rowsTbody = $('rowsTbody');
  const resultBox = $('resultBox');
  const copyBtn   = $('copyBtn');
  const addRowBtn = $('addRowBtn');

  const modal = $('modal');
  const modalBackdrop = $('modalBackdrop');
  const modalClose = $('modalClose');
  const modalCancel= $('modalCancel');
  const modalSave  = $('modalSave');
  const mName = $('mName');
  const mCode = $('mCode');
  const mLoc  = $('mLoc');
  const mState= $('mState');

  const LOCS = ['لوس','ساندي','بوليتو'];
  const STATES = ['في الميدان','مشغول','خارج الخدمة'];

  
let currentColorCanvas = null;
  let currentGrayCanvas = null;
  let currentScale = 1;
  let boxes = []; // {id,x0,y0,x1,y1,text,code,name,state,selected}
  let selectMode = false;
  let dragSel = {active:false,x0:0,y0:0,x1:0,y1:0};

  let rows = [];
  let editingId = null;

  const uid = ()=> Math.random().toString(36).slice(2) + Date.now().toString(36);

  function setProgress(p){
    const v = Math.max(0, Math.min(100, Math.round(p)));
    progressBar.style.width = v+'%';
    progressText.textContent = v+'%';
  }

  function sanitizeCode(s){
    return (s||'').toString().toUpperCase()
      .replace(/[\u200f\u200e\s]/g,'')
      .replace(/[–—]/g,'-')
      .replace(/[^A-Z0-9\-]/g,'')
      .replace(/-/g,'');
  }

  function sanitizeArabicName(s){
    const t = (s||'').toString()
      .replace(/[\u200f\u200e]/g,' ')
      .replace(/[0-9A-Z\-]+/gi,' ')
      .replace(/[!@#$%^&*()=+~`\\\/\[\]{}<>_|]/g,' ')
      .replace(/\s+/g,' ')
      .trim();
    const m = t.match(/[\u0600-\u06FF][\u0600-\u06FF\sـ]{1,}/g);
    return m ? m.join(' ').replace(/\s+/g,' ').trim() : '';
  }

  function bestCodeFromString(s){
    const t = (s||'').toString().replace(/\s+/g,'').replace(/[–—]/g,'-').toUpperCase();
    const patterns = [
      /\bDS-?\d{1,3}\b/, /\bDA-?\d{1,3}\b/, /\bAD-?\d{1,3}\b/,
      /\bD-?\d{1,3}\b/,  /\bN-?\d{1,3}\b/,  /\bC-?\d{1,3}\b/,
      /\bT-?\d{1,3}\b/,  /\bV-?\d{1,3}\b/,  /\bA-?\d{1,3}\b/
    ];
    for (const p of patterns){
      const m = t.match(p);
      if (m) return sanitizeCode(m[0]);
    }
    return '';
  }

  function upsertRow(item){
    const code = sanitizeCode(item.code);
    const name = sanitizeArabicName(item.name) || (item.name||'').trim();
    if (!code || !name) return;

    const loc = LOCS.includes(item.loc) ? item.loc : 'لوس';
    const state = STATES.includes(item.state) ? item.state : 'في الميدان';

    const ex = rows.find(r => sanitizeCode(r.code) === code);
    if (ex){
      ex.name = name; ex.loc = loc; ex.state = state;
    } else {
      rows.unshift({ id: uid(), code, name, loc, state });
    }
  }

  function fmtLine(r){
    const name = sanitizeArabicName(r.name) || r.name;
    const code = sanitizeCode(r.code);
    const suffix = (r.state && r.state !== 'في الميدان') ? ` - ( ${r.state} )` : '';
    return `${name} | ${code}${suffix}`;
  }

  function buildResult(){
    const rName = (receiverName.value||'').trim();
    const rCode = sanitizeCode(receiverCode.value||'');
    const dName = (deputyName.value||'').trim();
    const dCode = sanitizeCode(deputyCode.value||'');

    const valid = rows.filter(r => r && sanitizeCode(r.code) && (sanitizeArabicName(r.name) || (r.name||'').trim()));
    const outOfService = valid.filter(r => r.state === 'خارج الخدمة');
    const inField = valid.filter(r => r.state !== 'خارج الخدمة' && (!rCode || sanitizeCode(r.code) !== rCode));

    const byLoc = { 'لوس':[], 'ساندي':[], 'بوليتو':[] };
    inField.forEach(r => { if (byLoc[r.loc]) byLoc[r.loc].push(r); });

    const lines = [];
    lines.push('📌 استلام العمليات 📌','');
    lines.push(`المستلم : ${rName}${rCode ? ' | '+rCode : ''}`,'');
    lines.push(`النائب : ${dName}${dCode ? ' | '+dCode : ''}`,'');
    lines.push(`عدد و اسماء الوحدات الاسعافيه في الميدان :{${inField.length}}`,'');
    for (const loc of LOCS){
      lines.push(`🏥 مستشفى ${loc}`);
      (byLoc[loc]||[]).forEach(r=>lines.push(fmtLine(r)));
      lines.push('');
    }
    lines.push(`خارج الخدمة : (${outOfService.length})`,'');
    lines.push('🎙️ تم استلام العمليات و جاهزون للتعامل مع البلاغات','');
    lines.push('الملاحظات : تحديث');
    resultBox.value = lines.join('\n');
  }

  function renderRows(){
    rowsTbody.innerHTML = '';
    if (!rows.length){
      rowsTbody.innerHTML = `<tr><td colspan="5" style="color:rgba(234,240,255,.55);padding:14px;text-align:center;">لا توجد بيانات بعد</td></tr>`;
      buildResult(); return;
    }
    const frag = document.createDocumentFragment();
    for (const r of rows){
      const tr = document.createElement('tr');

      const tdC = document.createElement('td'); tdC.textContent = sanitizeCode(r.code);
      const tdN = document.createElement('td'); tdN.textContent = sanitizeArabicName(r.name) || r.name;

      const tdL = document.createElement('td');
      const sL = document.createElement('select');
      sL.className='pill';
      for (const l of LOCS){ const o=document.createElement('option'); o.value=l; o.textContent=l; if (r.loc===l) o.selected=true; sL.appendChild(o); }
      sL.addEventListener('change', ()=>{ r.loc=sL.value; buildResult(); });
      tdL.appendChild(sL);

      const tdS = document.createElement('td');
      const sS = document.createElement('select');
      sS.className = 'pill ' + (r.state === 'خارج الخدمة' ? 'bad' : 'ok');
      for (const st of STATES){ const o=document.createElement('option'); o.value=st; o.textContent=st; if (r.state===st) o.selected=true; sS.appendChild(o); }
      sS.addEventListener('change', ()=>{ r.state=sS.value; sS.className='pill ' + (r.state === 'خارج الخدمة' ? 'bad' : 'ok'); buildResult(); });
      tdS.appendChild(sS);

      const tdA = document.createElement('td');
      tdA.style.display='flex'; tdA.style.gap='8px';
      const bE = document.createElement('button'); bE.className='btn'; bE.type='button'; bE.textContent='تعديل';
      bE.addEventListener('click', ()=>openModal(r.id));
      const bD = document.createElement('button'); bD.className='btn ghost'; bD.type='button'; bD.textContent='حذف';
      bD.addEventListener('click', ()=>{ if (confirm('حذف هذا السطر؟')){ rows = rows.filter(x=>x.id!==r.id); renderRows(); }});
      tdA.appendChild(bE); tdA.appendChild(bD);

      tr.appendChild(tdC); tr.appendChild(tdN); tr.appendChild(tdL); tr.appendChild(tdS); tr.appendChild(tdA);
      frag.appendChild(tr);
    }
    rowsTbody.appendChild(frag);
    buildResult();
  }

  // Modal
  function openModal(id){
    editingId = id || null;
    const r = id ? rows.find(x=>x.id===id) : null;
    $('modalTitle').textContent = id ? 'تعديل' : 'إضافة';
    mName.value = r ? r.name : '';
    mCode.value = r ? r.code : '';
    mLoc.value  = r ? r.loc  : 'لوس';
    mState.value= r ? r.state: 'في الميدان';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden','false');
    setTimeout(()=>mName.focus(), 30);
  }
  function closeModal(){
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
    editingId = null;
  }
  modalBackdrop.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalClose.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalCancel.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
  modalSave.addEventListener('click', (e)=>{
    e.preventDefault();
    const name=(mName.value||'').trim();
    const code=sanitizeCode(mCode.value||'');
    if (!name || !code){ alert('يرجى إدخال الاسم والكود.'); return; }
    if (editingId){
      const r=rows.find(x=>x.id===editingId);
      if (r){ r.name=name; r.code=code; r.loc=mLoc.value; r.state=mState.value; }
    } else {
      upsertRow({ name, code, loc:mLoc.value, state:mState.value });
    }
    closeModal();
    renderRows();
  });

  // Text import
  function parsePairs(text){
    const lines = (text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const out = [];
    for (const line of lines){
      let namePart='', codePart='';
      const parts = line.split('|').map(s=>s.trim()).filter(Boolean);
      if (parts.length>=2){ namePart=parts[0]; codePart=parts.slice(1).join(' '); }
      else {
        const c = bestCodeFromString(line);
        if (c){ codePart=c; namePart=line.replace(new RegExp(c,'i'),' '); }
        else {
          const toks=line.split(/\s+/);
          codePart=toks.pop()||'';
          namePart=toks.join(' ');
        }
      }
      const code = bestCodeFromString(codePart) || sanitizeCode(codePart);
      const name = sanitizeArabicName(namePart) || namePart;
      if (code && name) out.push({ name, code, loc:'لوس', state:'في الميدان' });
    }
    return out;
  }
  importTextBtn?.addEventListener('click', (e)=>{
    e.preventDefault();
    const items = parsePairs(textInput.value);
    if (!items.length) return alert('ما تم العثور على أسماء/أكواد من النص.');
    items.forEach(upsertRow); renderRows();
  });
  clearTextBtn?.addEventListener('click', (e)=>{ e.preventDefault(); textInput.value=''; textInput.focus(); });

  // Preview
  function drawPreview(canvas){
    const ctx = previewCanvas.getContext('2d');
    const maxW = previewCanvas.clientWidth || 600;
    const scale = Math.min(1, maxW / canvas.width);
    previewCanvas.width = Math.max(1, Math.floor(canvas.width * scale));
    previewCanvas.height = Math.max(1, Math.floor(canvas.height * scale));
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0,0,previewCanvas.width,previewCanvas.height);
    ctx.drawImage(canvas,0,0,previewCanvas.width,previewCanvas.height);
    // scale from original canvas to preview
    currentScale = previewCanvas.width / canvas.width;
    syncOverlaySize();
    drawOverlay();
  }

  
  function syncOverlaySize(){
    if (!overlayCanvas) return;
    overlayCanvas.width = previewCanvas.width;
    overlayCanvas.height = previewCanvas.height;
    overlayCanvas.style.width = previewCanvas.style.width;
    overlayCanvas.style.height = previewCanvas.style.height;
  }

  function drawOverlay(){
    if (!overlayCanvas) return;
    const ctx = overlayCanvas.getContext('2d');
    ctx.clearRect(0,0,overlayCanvas.width,overlayCanvas.height);

    if (!currentColorCanvas || !boxes.length || !selectMode) return;

    ctx.save();
    for (const b of boxes){
      const x = b.x0 * currentScale;
      const y = b.y0 * currentScale;
      const w = (b.x1 - b.x0) * currentScale;
      const h = (b.y1 - b.y0) * currentScale;
      ctx.strokeStyle = b.selected ? 'rgba(56,225,166,.95)' : 'rgba(124,92,255,.60)';
      ctx.lineWidth = b.selected ? 2.5 : 1.5;
      ctx.setLineDash(b.selected ? [] : [6,4]);
      ctx.strokeRect(x,y,w,h);
      ctx.fillStyle = b.selected ? 'rgba(56,225,166,.12)' : 'rgba(124,92,255,.08)';
      ctx.fillRect(x,y,w,h);
    }

    if (dragSel.active){
      const x0 = Math.min(dragSel.x0, dragSel.x1);
      const y0 = Math.min(dragSel.y0, dragSel.y1);
      const x1 = Math.max(dragSel.x0, dragSel.x1);
      const y1 = Math.max(dragSel.y0, dragSel.y1);
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4,3]);
      ctx.strokeRect(x0,y0,Math.max(1,x1-x0),Math.max(1,y1-y0));
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(x0,y0,Math.max(1,x1-x0),Math.max(1,y1-y0));
    }

    ctx.restore();
  }

  function pointInBox(px,py,b){
    return px >= b.x0*currentScale && px <= b.x1*currentScale && py >= b.y0*currentScale && py <= b.y1*currentScale;
  }

  function toggleSelectMode(on){
    selectMode = !!on;
    if (selectMode){
      addSelectedBtn.style.display = 'inline-flex';
      overlayCanvas.style.cursor = 'crosshair';
    } else {
      addSelectedBtn.style.display = 'none';
      overlayCanvas.style.cursor = 'default';
      boxes.forEach(b=>b.selected=false);
      dragSel.active=false;
    }
    drawOverlay();
  }

  // Image ops
  function canvasFromImage(img){
    const c=document.createElement('canvas');
    const maxW=1800;
    const s=Math.min(1, maxW/img.naturalWidth);
    c.width=Math.floor(img.naturalWidth*s);
    c.height=Math.floor(img.naturalHeight*s);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(img,0,0,c.width,c.height);
    return c;
  }
  function cropCanvas(src,x,y,w,h){
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.floor(w)); c.height=Math.max(1,Math.floor(h));
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(src,x,y,w,h,0,0,c.width,c.height);
    return c;
  }
  function autoCrop(src,pad=18){
    const w=src.width,h=src.height,ctx=src.getContext('2d',{willReadFrequently:true});
    const img=ctx.getImageData(0,0,w,h),d=img.data;
    let minX=w,minY=h,maxX=-1,maxY=-1;
    for (let y=0;y<h;y++){
      let row=false;
      for (let x=0;x<w;x++){
        const i=(y*w+x)*4;
        const v=(d[i]+d[i+1]+d[i+2])/3;
        if (v<135){ row=true; if (x<minX) minX=x; if (x>maxX) maxX=x; }
      }
      if (row){ if (y<minY) minY=y; if (y>maxY) maxY=y; }
    }
    if (maxX<0) return src;
    minX=Math.max(0,minX-pad); minY=Math.max(0,minY-pad);
    maxX=Math.min(w-1,maxX+pad); maxY=Math.min(h-1,maxY+pad);
    return cropCanvas(src,minX,minY,maxX-minX+1,maxY-minY+1);
  }
  function toGrayAndBoost(canvas){
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    const w=canvas.width,h=canvas.height;
    const img=ctx.getImageData(0,0,w,h);
    const d=img.data;
    for (let i=0;i<d.length;i+=4){
      const v = (0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]);
      let c = (v - 128) * 1.25 + 128;
      c = Math.max(0, Math.min(255, c));
      d[i]=d[i+1]=d[i+2]=c;
      d[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    return canvas;
  }

  function segmentLines(canvas){
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const w=canvas.width,h=canvas.height;
    const img=ctx.getImageData(0,0,w,h);
    const d=img.data;
    const thr=170;
    const proj = new Uint32Array(h);
    for (let y=0;y<h;y++){
      let cnt=0;
      for (let x=0;x<w;x++){
        const i=(y*w+x)*4;
        const v=d[i];
        if (v < thr) cnt++;
      }
      proj[y]=cnt;
    }
    const sm = new Uint32Array(h);
    const win=6;
    for (let y=0;y<h;y++){
      let s=0;
      for (let k=-win;k<=win;k++){
        const yy=y+k;
        if (yy>=0 && yy<h) s += proj[yy];
      }
      sm[y]=s;
    }
    const minInk = Math.max(35, Math.floor(w*0.03));
    const lines=[];
    let inSeg=false, start=0;
    for (let y=0;y<h;y++){
      const ink = sm[y];
      if (!inSeg && ink>minInk){ inSeg=true; start=y; }
      if (inSeg && ink<=minInk){
        const end=y;
        if (end-start >= 16) lines.push({y0:start, y1:end});
        inSeg=false;
      }
    }
    if (inSeg) lines.push({y0:start, y1:h-1});

    const merged=[];
    for (const ln of lines){
      if (!merged.length){ merged.push({...ln}); continue; }
      const last=merged[merged.length-1];
      if (ln.y0 - last.y1 <= 10) last.y1 = ln.y1;
      else merged.push({...ln});
    }
    return merged.map(l=>{
      const pad=6;
      return { y0: Math.max(0, l.y0-pad), y1: Math.min(h-1, l.y1+pad) };
    });
  }

  function detectStateByDot(src, y0, y1){
    const ctx = src.getContext('2d',{willReadFrequently:true});
    const w=src.width, h=src.height;
    const x0 = Math.floor(w*0.86);
    const x1 = Math.floor(w*0.98);
    const yy0 = Math.max(0, y0);
    const yy1 = Math.min(h-1, y1);
    const img = ctx.getImageData(x0, yy0, Math.max(1,x1-x0), Math.max(1,yy1-yy0));
    const d = img.data;
    let red=0, green=0;
    for (let i=0;i<d.length;i+=4){
      const r=d[i], g=d[i+1], b=d[i+2];
      if (r+g+b < 60) continue;
      if (r > 160 && g < 120 && b < 120) red++;
      if (g > 160 && r < 140 && b < 140) green++;
    }
    if (red > green*1.2 && red > 25) return 'خارج الخدمة';
    return 'في الميدان';
  }

  async function createWorkerOnce(){
    const worker = await Tesseract.createWorker('ara+eng', 1, { logger: ()=>{} });
    await worker.setParameters({ preserve_interword_spaces: '1' });
    return worker;
  }
  let sharedWorkerPromise = null;
  function getWorker(){
    if (!sharedWorkerPromise) sharedWorkerPromise = createWorkerOnce();
    return sharedWorkerPromise;
  }
  async function recognizeLine(worker, canvas, whitelist){
    const params = { tessedit_pageseg_mode: '7' };
    if (whitelist) params.tessedit_char_whitelist = whitelist;
    else params.tessedit_char_whitelist = '';
    await worker.setParameters(params);
    const { data } = await worker.recognize(canvas);
    return (data?.text || '').trim();
  }

  async function runSmartExtract(file){
    try{
      setProgress(0);
      // Hide intro after first extraction starts
      hideIntro();
      try{ localStorage.setItem('introSeen','1'); }catch{}

      const url=URL.createObjectURL(file);
      const img=new Image();
      img.crossOrigin='anonymous';
      img.src=url;
      await img.decode();

      // Color canvas (for خارج الخدمة dot)
      let colorBase = canvasFromImage(img);
      colorBase = autoCrop(colorBase, 28);

      // Gray canvas (for OCR)
      let base = document.createElement('canvas');
      base.width = colorBase.width; base.height = colorBase.height;
      base.getContext('2d').drawImage(colorBase,0,0);
      toGrayAndBoost(base);

      currentColorCanvas = colorBase;
      currentGrayCanvas = base;
      boxes = [];
      toggleSelectMode(false);

      // show preview
      drawPreview(colorBase);

      const worker = await getWorker();
      await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' });

      setProgress(20);
      const { data } = await worker.recognize(base);
      const lines = (data?.lines || []).filter(l => (l?.text||'').trim().length);

      // Build interactive boxes from OCR layout
      for (let i=0;i<lines.length;i++){
        const ln = lines[i];
        const t = (ln.text||'').trim();
        const code = bestCodeFromString(t);
        if (!code) continue;
        const name = sanitizeArabicName(t.replace(new RegExp(code,'i'),' '));
        if (!name) continue;

        const bb = ln.bbox || ln.boundingBox || ln;
        const x0 = bb.x0 ?? bb.x ?? 0;
        const y0 = bb.y0 ?? bb.y ?? 0;
        const x1 = bb.x1 ?? (bb.x + bb.w) ?? base.width;
        const y1 = bb.y1 ?? (bb.y + bb.h) ?? base.height;

        const state = detectStateByDot(colorBase, Math.floor(y0), Math.floor(y1));
        boxes.push({ id: uid(), x0, y0, x1, y1, text:t, code, name, state, selected:false });
      }

      setProgress(70);

      // Auto-fill import text and import into list
      const formatted = boxes.map(b => `${b.name} | ${b.code}`);
      if (formatted.length){
        textInput.value = formatted.join('
');
        const items = parsePairs(textInput.value);
        items.forEach(it => {
          // set state from box match by code
          const b = boxes.find(x => sanitizeCode(x.code) === sanitizeCode(it.code));
          if (b) it.state = b.state;
          upsertRow(it);
        });
        renderRows();
      } else {
        // Fallback to previous block parse if no boxes
        const raw = (data?.text||'').trim();
        const items = (raw ? parsePairs(raw) : []);
        if (items.length){
          textInput.value = items.map(i=>`${i.name} | ${i.code}`).join('
');
          items.forEach(upsertRow); renderRows();
        } else {
          alert('لم يتم استخراج أسماء/أكواد بشكل كافٍ. حاول أن تكون الصورة أقرب للقائمة.');
        }
      }

      setProgress(100);
      drawOverlay();
      URL.revokeObjectURL(url);
    } catch (e){
      console.error(e);
      alert('حدث خطأ أثناء الاستخراج. جرّب النص كبديل.');
      setProgress(0);
    }
  }

  imageInput.addEventListener('change', (e)=>{
    const f=e.target.files?.[0];
    if (f) runSmartExtract(f);
    imageInput.value='';
  });

  dropzone.addEventListener('click', ()=>dropzone.focus());
  dropzone.addEventListener('dragover', (e)=>{ e.preventDefault(); });
  dropzone.addEventListener('drop', (e)=>{ e.preventDefault(); const f=e.dataTransfer?.files?.[0]; if (f) runSmartExtract(f); });

  // Manual selection (Google-like)
  toggleSelectBtn?.addEventListener('click', (e)=>{
    e.preventDefault();
    if (!currentColorCanvas || !boxes.length){
      alert('ارفع/الصق صورة أولاً حتى يتم التحليل.');
      return;
    }
    toggleSelectMode(!selectMode);
  });

  function getOverlayPoint(evt){
    const rect = overlayCanvas.getBoundingClientRect();
    const x = (evt.clientX - rect.left) * (overlayCanvas.width / rect.width);
    const y = (evt.clientY - rect.top) * (overlayCanvas.height / rect.height);
    return {x,y};
  }

  overlayCanvas?.addEventListener('mousedown', (e)=>{
    if (!selectMode) return;
    const p = getOverlayPoint(e);
    dragSel.active=true; dragSel.x0=p.x; dragSel.y0=p.y; dragSel.x1=p.x; dragSel.y1=p.y;
    drawOverlay();
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e)=>{
    if (!selectMode || !dragSel.active) return;
    const p = getOverlayPoint(e);
    dragSel.x1=p.x; dragSel.y1=p.y;
    drawOverlay();
  });

  window.addEventListener('mouseup', ()=>{
    if (!selectMode || !dragSel.active) return;
    dragSel.active=false;
    const x0=Math.min(dragSel.x0,dragSel.x1), y0=Math.min(dragSel.y0,dragSel.y1);
    const x1=Math.max(dragSel.x0,dragSel.x1), y1=Math.max(dragSel.y0,dragSel.y1);
    const w=x1-x0, h=y1-y0;

    // If drag tiny -> treat as click toggle
    if (w < 6 && h < 6){
      // toggle nearest box
      const hit = boxes.find(b => pointInBox(x0,y0,b));
      if (hit){ hit.selected = !hit.selected; }
      drawOverlay();
      return;
    }

    // select boxes intersecting rectangle
    for (const b of boxes){
      const bx0=b.x0*currentScale, by0=b.y0*currentScale, bx1=b.x1*currentScale, by1=b.y1*currentScale;
      const inter = !(bx1 < x0 || bx0 > x1 || by1 < y0 || by0 > y1);
      if (inter) b.selected = true;
    }
    drawOverlay();
  });

  addSelectedBtn?.addEventListener('click', (e)=>{
    e.preventDefault();
    if (!boxes.length) return;

    const selected = boxes.filter(b=>b.selected);
    if (!selected.length){ alert('ما تم تحديد أي سطر.'); return; }

    const formatted = selected.map(b => `${b.name} | ${b.code}`);
    textInput.value = formatted.join('\n');

    const items = parsePairs(textInput.value);
    items.forEach(it=>{
      const b = selected.find(x => sanitizeCode(x.code)===sanitizeCode(it.code));
      if (b) it.state = b.state;
      upsertRow(it);
    });
    renderRows();
    toggleSelectMode(false);
  });


  document.addEventListener('paste', (e)=>{
    if (document.activeElement !== dropzone) return;
    const items=e.clipboardData?.items||[];
    for (const it of items){
      if (it.type && it.type.startsWith('image/')){
        const f=it.getAsFile();
        if (f) runSmartExtract(f);
        e.preventDefault();
        break;
      }
    }
  });

  addRowBtn.addEventListener('click', (e)=>{ e.preventDefault(); openModal(null); });

  copyBtn.addEventListener('click', async (e)=>{
    e.preventDefault();
    try{
      await navigator.clipboard.writeText(resultBox.value||'');
      copyBtn.textContent='تم النسخ';
      setTimeout(()=>copyBtn.textContent='نسخ النتيجة', 900);
    }catch{ alert('تعذر النسخ تلقائيًا. انسخ يدويًا.'); }
  });

  [receiverName, receiverCode, deputyName, deputyCode].forEach(el => el.addEventListener('input', buildResult));

  setProgress(0);
  renderRows();
})();