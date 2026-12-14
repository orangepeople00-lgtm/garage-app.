/* Estimate sheet print/PDF fit v9: added notes are never clipped in the PDF or print; v8: no html2pdf page-break spacers (they pushed the price box off the page); v7: a long estimate is captured at its full height (never clipped) and
   scaled uniformly into the 0.5in inset; v6: same designed 8.5x11 letter capture as v4
   (footer and full bottom bar, 0.5in safe inset, no reflow), plus reliable
   loading of the self-hosted html2pdf library and a Print/Save as PDF fallback.
   Do not reflow or restyle the sheet. */
(function(global){
  var SAFE_MARGIN = 0.5; // inches
  var AGB_SHEET_FIT_V = '9';
  var PDF_LIB_FILE = 'vendor/html2pdf.bundle.min.js';
  var PDF_LIB_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
  var PDF_WAIT_MS = 20000;
  var PDF_RETRIES = 3;

  function pageSize(){
    var landscape=false;
    try{
      var sh=document.querySelector('.sheet');
      if(sh){
        var cs=getComputedStyle(sh);
        landscape=(parseFloat(cs.width)||0) > (parseFloat(cs.height)||0)+20;
      }
    }catch(_){}
    return landscape ? {w:11,h:8.5,orient:'landscape'} : {w:8.5,h:11,orient:'portrait'};
  }

  function pxPerIn(doc){
    doc=doc||document;
    var d=doc.createElement('div');
    d.style.cssText='position:absolute;left:-9999px;top:0;width:1in;height:1in;margin:0;padding:0;border:0;';
    (doc.body||doc.documentElement).appendChild(d);
    var n=d.getBoundingClientRect().width;
    d.parentNode.removeChild(d);
    return (n>0)?n:96;
  }

  /* Keep the designed letter page: fixed width, footer pinned to the bottom.
     hIn = page height in inches to fix the sheet to (at least a full letter page,
     taller when the estimate is long). hIn null = natural height, used to measure. */
  function designCss(pg, hIn){
    var fixed=(hIn!=null && hIn>0);
    var hh=fixed?hIn:pg.h;
    return (
      'html{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important;}'+
      'html,body{margin:0!important;padding:0!important;width:'+pg.w+'in!important;'+(fixed?('height:'+hh+'in!important;min-height:'+hh+'in!important;max-height:'+hh+'in!important;overflow:hidden!important;'):('height:auto!important;min-height:'+pg.h+'in!important;max-height:none!important;overflow:visible!important;'))+'background:#fff!important;}'+
      '.sheet,#pdfExportSheet{width:'+pg.w+'in!important;min-width:'+pg.w+'in!important;max-width:'+pg.w+'in!important;'+(fixed?('height:'+hh+'in!important;min-height:'+hh+'in!important;max-height:'+hh+'in!important;overflow:hidden!important;'):('height:auto!important;min-height:'+pg.h+'in!important;max-height:none!important;overflow:visible!important;'))+'margin:0!important;transform:none!important;box-shadow:none!important;display:flex!important;flex-direction:column!important;}'+
      '.footer{margin-top:auto!important;flex:0 0 auto!important;position:relative!important;top:auto!important;bottom:auto!important;display:flex!important;}'+
      '.actions,.estimate-assistant,.no-print,.noprint,.sheet-ai-panel{display:none!important;}'
    );
  }

  function applyDesign(doc, pg, hIn){
    if(!doc) return;
    var st=doc.getElementById('agbPdfDesign');
    if(!st){
      st=doc.createElement('style');
      st.id='agbPdfDesign';
      (doc.head||doc.documentElement).appendChild(st);
    }
    st.textContent=designCss(pg, hIn);
  }

  /* Full height of the sheet in inches (never less than one letter page).
     The sheet must be in natural mode: width fixed, height auto. */
  /* Added notes can be clipped in the PDF: on screen the edit buttons make the
     item table taller, so the notes box beside it has more room. The PDF drops
     those buttons, the table gets shorter, and the notes box (overflow hidden,
     fixed max-height from the notes fit) cuts off the last notes. Let the notes
     show in full and grow the sheet until every note sits above the footer. */
  function unclipNotes(sheet){
    var panel=sheet.querySelector('.notes-panel'), ul=sheet.querySelector('ul.notes');
    [panel, ul].forEach(function(el){
      if(!el) return;
      el.style.setProperty('max-height','none','important');
      el.style.setProperty('height','auto','important');
      el.style.setProperty('overflow','visible','important');
    });
    if(ul){
      ul.style.setProperty('flex','0 0 auto','important');
      ul.style.setProperty('justify-content','flex-start','important');
    }
  }

  function notesContentBottom(doc, sheet, lis){
    var st=sheet.getBoundingClientRect().top;
    var contentBottom=0;
    var rg=doc.createRange();
    for(var i=0;i<lis.length;i++){
      var lb=lis[i].getBoundingClientRect().bottom-st;
      if(lb>contentBottom) contentBottom=lb;
      try{
        rg.selectNodeContents(lis[i]);
        var rr=rg.getClientRects();
        for(var q=0;q<rr.length;q++){ var rb=rr[q].bottom-st; if(rb>contentBottom) contentBottom=rb; }
      }catch(_){}
    }
    return contentBottom;
  }

  function notesOverflow(doc, sheet, lis){
    void sheet.offsetHeight;
    var st=sheet.getBoundingClientRect().top;
    var panel=sheet.querySelector('.notes-panel');
    var pb=panel ? (parseFloat(getComputedStyle(panel).paddingBottom)||0)+(parseFloat(getComputedStyle(panel).borderBottomWidth)||0) : 0;
    var footer=sheet.querySelector('.footer');
    var limit=footer ? footer.getBoundingClientRect().top-st : sheet.getBoundingClientRect().height;
    // The notes panel must also end above the footer.
    return notesContentBottom(doc, sheet, lis)+pb+6-limit;
  }

  /* html2canvas copy of the capture: the canvas size is already fixed, so the
     sheet cannot grow. If notes still run past the footer, shrink the notes
     text until every note fits above the footer. */
  function shrinkNotesToFit(doc, sheet, lis){
    var ul=sheet.querySelector('ul.notes');
    var f=parseFloat(getComputedStyle(ul).fontSize)||13;
    for(var k=0;k<24;k++){
      if(notesOverflow(doc, sheet, lis)<=1) return;
      f=Math.round((f-0.5)*10)/10;
      if(f<6) return;
      var r=function(n){ return (Math.round(n*10)/10)+'px'; };
      ul.style.setProperty('font-size',r(f),'important');
      ul.style.setProperty('line-height','1.25','important');
      var items=sheet.querySelectorAll('ul.notes li');
      for(var i=0;i<items.length;i++) items[i].style.setProperty('margin-bottom',r(f*0.3),'important');
    }
  }

  function unclipNotesCss(doc){
    var st=doc.getElementById('agbNotesUnclip');
    if(!st){ st=doc.createElement('style'); st.id='agbNotesUnclip'; (doc.head||doc.documentElement).appendChild(st); }
    st.textContent='html body .sheet .notes-panel,html body .sheet ul.notes,html body .sheet ul.notes li{max-height:none!important;overflow:visible!important;}'+
      'html body .sheet .notes-panel{height:auto!important;}'+
      'html body .sheet ul.notes{height:auto!important;flex:0 0 auto!important;justify-content:flex-start!important;}';
  }

  /* html2canvas draws the notes lower than the browser lays them out in the
     capture (about one text line per note, and more for multi-line notes), so
     notes that fit above the footer in the capture can still end up under the
     footer in the PDF. Measure that extra and shrink the notes just enough. */
  function shrinkNotesForCanvas(doc, sheet, lis){
    try{
      var ul=sheet.querySelector('ul.notes');
      var f=parseFloat(getComputedStyle(ul).fontSize)||13;
      var r=function(n){ return (Math.round(n*10)/10)+'px'; };
      for(var k=0;k<16;k++){
        void sheet.offsetHeight;
        var lh=parseFloat(getComputedStyle(ul).lineHeight)||f*1.3;
        var extra=0;
        for(var i=0;i<lis.length;i++){
          var h=lis[i].getBoundingClientRect().height;
          var lines=Math.max(1, Math.round(h/lh));
          extra+=0.5*lh*lines;
        }
        var over=notesOverflow(doc, sheet, lis)+extra;
        if(over<=0) return;
        if(f<=8) return;
        f=Math.round((f-0.5)*10)/10;
        ul.style.setProperty('font-size',r(f),'important');
        ul.style.setProperty('line-height','1.3','important');
        for(var j=0;j<lis.length;j++) lis[j].style.setProperty('margin-bottom',r(f*0.35),'important');
      }
    }catch(_){}
  }

  function growSheetForNotes(doc, sheet, pg){
    try{
      var ul=sheet.querySelector('ul.notes');
      if(!ul) return;
      var lis=ul.querySelectorAll('li');
      if(!lis.length) return;
      var fixed=sheet.style.getPropertyPriority('max-height')==='important' && sheet.style.getPropertyValue('max-height')!=='none' && sheet.style.getPropertyValue('max-height')!=='';
      void sheet.offsetHeight;
      var nfs=doc.getElementById('agbNotesFit');
      var clipped=(ul.scrollHeight>ul.clientHeight+1) || notesOverflow(doc, sheet, lis)>1 || !!(nfs && nfs.textContent && nfs.textContent.length);
      if(!clipped) return; // every note already shows: leave the sheet exactly as designed
      // Notes are cut off (e.g. notes added while editing: the edit buttons made the
      // table taller on screen, the PDF drops them, so the notes box is shorter).
      // Use the notes' normal size, let them show in full, then fit them.
      var nf=doc.getElementById('agbNotesFit');
      if(nf && nf.textContent) nf.textContent='';
      unclipNotes(sheet);
      unclipNotesCss(doc);
      if(fixed){
        // Fixed capture size: never grow past it (the canvas would cut the bottom off).
        var fh=sheet.style.getPropertyValue('height')||getComputedStyle(sheet).height;
        sheet.style.setProperty('min-height',fh,'important');
        sheet.style.setProperty('max-height',fh,'important');
        sheet.style.setProperty('height',fh,'important');
        if(notesOverflow(doc, sheet, lis)>1) shrinkNotesToFit(doc, sheet, lis);
        return;
      }
      shrinkNotesForCanvas(doc, sheet, lis);
      var ppi=pxPerIn(doc);
      for(var pass=0; pass<5; pass++){
        var over=notesOverflow(doc, sheet, lis);
        if(over<=1) return;
        var cur=sheet.getBoundingClientRect().height;
        var nh=Math.ceil(((cur+over)/ppi)*100)/100;
        sheet.style.setProperty('min-height',nh+'in','important');
        void sheet.offsetHeight;
      }
    }catch(_){}
  }

  function measureNaturalIn(doc, sheet, pg){
    try{
      void sheet.offsetHeight;
      var ppi=pxPerIn(doc);
      var h=Math.max(sheet.scrollHeight||0, Math.ceil(sheet.getBoundingClientRect().height||0));
      var kids=sheet.children;
      for(var i=0;i<kids.length;i++){
        var r=kids[i].getBoundingClientRect(), s=sheet.getBoundingClientRect();
        var bottom=r.bottom-s.top;
        if(bottom>h) h=Math.ceil(bottom);
      }
      var inch=Math.ceil((h/ppi)*100)/100;
      return Math.max(pg.h, inch);
    }catch(_){ return pg.h; }
  }

  function installPrintCss(doc, hIn){
    doc=doc||document;
    var st=doc.getElementById('agbSheetPrintFit');
    if(!st){
      st=doc.createElement('style');
      st.id='agbSheetPrintFit';
      (doc.head||doc.documentElement).appendChild(st);
    }
    var pg=pageSize();
    hIn=Math.max(pg.h, hIn||pg.h);
    var fit=Math.min((pg.w-2*SAFE_MARGIN)/pg.w, (pg.h-2*SAFE_MARGIN)/hIn, 1);
    if(hIn>pg.h+0.01){
      // Long estimate: shrink the layout itself (zoom) so it paginates as one page.
      st.textContent=
        '@page{size:Letter;margin:0 !important;}'+
        '@media print{'+
          'html:root,html:root body,html body{width:'+pg.w+'in!important;height:'+pg.h+'in!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important;}'+
          '#agbPrintFitWrap{display:flex!important;justify-content:center!important;align-items:flex-start!important;position:relative!important;box-sizing:border-box!important;margin:0!important;padding:'+SAFE_MARGIN+'in!important;background:#fff!important;overflow:hidden!important;width:'+pg.w+'in!important;height:'+pg.h+'in!important;page-break-inside:avoid!important;break-inside:avoid!important;}'+
          'html body .sheet,.sheet,html body #agbPrintFitWrap .sheet{'+
            'width:'+pg.w+'in!important;min-width:'+pg.w+'in!important;max-width:'+pg.w+'in!important;height:'+hIn+'in!important;min-height:'+hIn+'in!important;max-height:'+hIn+'in!important;'+
            'overflow:hidden!important;margin:0 auto!important;position:static!important;transform:none!important;zoom:'+fit+'!important;'+
          '}'+
          '.footer{margin-top:auto!important;flex:0 0 auto!important;overflow:visible!important;}'+
          '.actions,.estimator-assistant,.estimate-assistant,.no-print,.sheet-ai-panel{display:none!important;}'+
        '}';
      return;
    }
    st.textContent=
      '@page{size:Letter;margin:0 !important;}'+
      '@media print{'+
        'html:root,html:root body,html body{width:'+pg.w+'in!important;height:'+pg.h+'in!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important;}'+
        '#agbPrintFitWrap{display:block;margin:0 auto;background:#fff;overflow:hidden;width:'+pg.w+'in;height:'+pg.h+'in;page-break-inside:avoid!important;break-inside:avoid!important;}'+
        'html body .sheet,.sheet,html body #agbPrintFitWrap .sheet{'+
          'width:'+pg.w+'in!important;height:'+hIn+'in!important;min-height:'+hIn+'in!important;max-height:'+hIn+'in!important;'+
          'overflow:hidden!important;margin:0!important;'+
          'position:absolute!important;top:0!important;left:0!important;'+
          'transform-origin:top left!important;'+
          'transform:translate('+SAFE_MARGIN+'in,'+SAFE_MARGIN+'in) scale('+fit+') !important;'+
        '}'+
        '.footer{margin-top:auto!important;flex:0 0 auto!important;overflow:visible!important;}'+
        '.actions,.estimate-assistant,.no-print,.sheet-ai-panel{display:none!important;}'+
      '}';
  }

  function unwrapPrintFit(){
    var wrap=document.getElementById('agbPrintFitWrap');
    var sheet=document.querySelector('.sheet');
    if(wrap && sheet && wrap.contains(sheet) && wrap.parentNode){
      wrap.parentNode.insertBefore(sheet, wrap);
      wrap.parentNode.removeChild(wrap);
    }
  }

  function clearSheetPrintScale(){
    unwrapPrintFit();
    var sheet=document.querySelector('.sheet');
    if(!sheet) return;
    sheet.style.transform='';
    sheet.style.transformOrigin='';
    sheet.style.marginBottom='';
    sheet.style.marginRight='';
    sheet.style.position='';
    try{ sheet.style.zoom=''; }catch(_){}
  }

  function restoreDesignSize(sheet, pg, hIn){
    var fixed=(hIn!=null && hIn>0);
    sheet.style.setProperty('width',pg.w+'in','important');
    if(fixed){
      sheet.style.setProperty('height',hIn+'in','important');
      sheet.style.setProperty('min-height',hIn+'in','important');
      sheet.style.setProperty('max-height',hIn+'in','important');
      sheet.style.setProperty('overflow','hidden','important');
    }else{
      sheet.style.setProperty('height','auto','important');
      sheet.style.setProperty('min-height',pg.h+'in','important');
      sheet.style.setProperty('max-height','none','important');
      sheet.style.setProperty('overflow','visible','important');
    }
    sheet.style.setProperty('margin','0','important');
    sheet.style.transform='';
    try{ sheet.style.zoom=''; }catch(_){}
    var footer=sheet.querySelector('.footer');
    if(footer){
      footer.style.setProperty('margin-top','auto','important');
      footer.style.setProperty('flex','0 0 auto','important');
      footer.style.setProperty('position','relative','important');
      footer.style.setProperty('display','flex','important');
    }
    void sheet.offsetHeight;
  }

  function fitSheetToOnePrintedPage(){
    var sheet=document.querySelector('.sheet');
    if(!sheet) return;
    clearSheetPrintScale();
    var pg=pageSize();
    applyDesign(document, pg, null);
    restoreDesignSize(sheet, pg, null);
    try{ if(typeof global.agbFitNoPhotoNotes==='function') global.agbFitNoPhotoNotes(document); }catch(_){}
    growSheetForNotes(document, sheet, pg);
    var hIn=measureNaturalIn(document, sheet, pg);
    installPrintCss(document, hIn);
    applyDesign(document, pg, hIn);
    restoreDesignSize(sheet, pg, hIn);
    var fit=Math.min((pg.w-2*SAFE_MARGIN)/pg.w, (pg.h-2*SAFE_MARGIN)/hIn, 1);
    var wrap=document.createElement('div');
    wrap.id='agbPrintFitWrap';
    sheet.parentNode.insertBefore(wrap, sheet);
    wrap.appendChild(sheet);
    wrap.style.width=pg.w+'in';
    wrap.style.height=pg.h+'in';
    wrap.style.overflow='hidden';
    wrap.style.background='#fff';
    if(hIn>pg.h+0.01){ sheet.style.transform=''; return; } // long: print CSS zooms the layout
    sheet.style.transformOrigin='top left';
    sheet.style.transform='translate('+SAFE_MARGIN+'in,'+SAFE_MARGIN+'in) scale('+fit+')';
  }

  /* Collapse every run of whitespace to one space (no backslash escapes, so
     this file can be pasted into the sheet template string unchanged). */
  function normText(s){
    s=String(s||'');
    var out='', gap=false;
    for(var i=0;i<s.length;i++){
      var c=s.charCodeAt(i);
      if(c<=32 || c===160){ gap=true; continue; }
      if(gap && out) out+=' ';
      gap=false;
      out+=s.charAt(i);
    }
    return out;
  }

  /* True only for the Download PDF control itself: a button, link, input or
     role=button element whose OWN short label says Download PDF. A container
     (body, .sheet, the toolbar) that merely contains such a button is not one,
     so tapping or editing anywhere else on the sheet never starts a download. */
  function isDownloadPdfControl(el){
    if(!el || el.nodeType!==1 || !el.getAttribute) return false;
    var tag=String(el.tagName||'').toUpperCase();
    var oc=el.getAttribute('onclick')||'';
    var isControl = tag==='BUTTON' || tag==='A' || tag==='INPUT' || el.getAttribute('role')==='button' || !!oc;
    if(!isControl) return false;
    if(oc.indexOf('rsDownloadPdf')>=0) return false;
    try{ if(!el.ownerDocument.querySelector('.sheet')) return false; }catch(_){}
    if(oc.indexOf('downloadEstimatePdf')>=0) return true;
    var label=normText(tag==='INPUT' ? (el.value||el.getAttribute('aria-label')||'') : (el.textContent||'')).toLowerCase();
    if(!label) label=normText(el.getAttribute('aria-label')||'').toLowerCase();
    if(!label || label.length>40) return false;
    return label.indexOf('download')>=0 && label.indexOf('pdf')>=0;
  }

  function safeFileName(s){
    var bad='/:*?"<>|'+String.fromCharCode(92), out='', dash=false;
    s=String(s||'');
    for(var i=0;i<s.length;i++){
      var ch=s.charAt(i);
      if(bad.indexOf(ch)>=0){ if(!dash) out+='-'; dash=true; } else { out+=ch; dash=false; }
    }
    return out;
  }

  function bindDownloadButtons(doc){
    doc=doc||document;
    var nodes=doc.querySelectorAll('button, a, input[type="button"], [role="button"], [onclick]');
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      if(!isDownloadPdfControl(el)) continue;
      try{ el.setAttribute('onclick','return false;'); }catch(_){}
      el.onclick=function(ev){
        if(ev){ try{ ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); }catch(_){} }
        downloadEstimatePdf();
        return false;
      };
    }
  }

  function hostDocument(){
    try{
      if(window.frameElement && window.parent && window.parent.document && window.parent.document.body)
        return window.parent.document;
    }catch(_){}
    return document;
  }

  function copyStyles(fromDoc, toDoc){
    var head=toDoc.head||toDoc.documentElement;
    var nodes=fromDoc.querySelectorAll('style, link[rel="stylesheet"]');
    for(var i=0;i<nodes.length;i++){
      try{
        var n=nodes[i];
        if(n.id==='agbPdfUnclamp' || n.id==='agbPdfDesign' || n.id==='agbSheetPrintFit') continue;
        if(n.tagName==='STYLE'){
          var st=toDoc.createElement('style');
          st.textContent=n.textContent||'';
          head.appendChild(st);
        }else if(n.href){
          var ln=toDoc.createElement('link');
          ln.rel='stylesheet';
          ln.href=n.href;
          head.appendChild(ln);
        }
      }catch(_){}
    }
  }

  function buildCaptureIframe(sheet, pg){
    var srcDoc=sheet.ownerDocument||document;
    var hostDoc=hostDocument();
    var iframe=hostDoc.createElement('iframe');
    iframe.id='agbPdfCaptureFrame';
    iframe.setAttribute('aria-hidden','true');
    iframe.style.cssText='position:fixed;left:0;top:0;width:'+pg.w+'in;height:'+pg.h+'in;border:0;opacity:0;pointer-events:none;background:#fff;z-index:2147483646;';
    (hostDoc.body||hostDoc.documentElement).appendChild(iframe);
    var idoc=iframe.contentDocument;
    idoc.open();
    idoc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Estimate PDF</title></head><body></body></html>');
    idoc.close();
    copyStyles(srcDoc, idoc);
    applyDesign(idoc, pg, null);
    var clone=sheet.cloneNode(true);
    clone.id='pdfExportSheet';
    clone.querySelectorAll('.no-print, .noprint, .rs-nophoto-bar, .rs-optnote-off, .sheet-row-remove, .sheet-row-add, .sheet-row-tools, .sheet-add-row, .sheet-note-add-bar, .actions, .sheet-ai-panel').forEach(function(el){
      try{ el.remove(); }catch(_){}
    });
    clone.querySelectorAll('[contenteditable]').forEach(function(el){
      try{ el.removeAttribute('contenteditable'); }catch(_){}
    });
    (idoc.body||idoc.documentElement).appendChild(idoc.adoptNode ? idoc.adoptNode(clone) : clone);
    applyDesign(idoc, pg, null);
    var sh=idoc.querySelector('.sheet')||idoc.getElementById('pdfExportSheet');
    if(sh) restoreDesignSize(sh, pg, null);
    try{
      if(typeof idoc.defaultView!=='undefined' && srcDoc.defaultView && typeof srcDoc.defaultView.agbFitNoPhotoNotes==='function'){
        srcDoc.defaultView.agbFitNoPhotoNotes(idoc);
      }else if(typeof global.agbFitNoPhotoNotes==='function'){
        global.agbFitNoPhotoNotes(idoc);
      }
    }catch(_){}
    return iframe;
  }

  async function waitImages(doc){
    var imgs=[].slice.call(doc.querySelectorAll('img'));
    await Promise.all(imgs.map(async function(img){
      try{
        var src=img.getAttribute('src')||'';
        if(!src || src.indexOf('data:')===0){
          if(!img.complete){
            await new Promise(function(resolve){
              img.addEventListener('load',resolve,{once:true});
              img.addEventListener('error',resolve,{once:true});
              setTimeout(resolve,2000);
            });
          }
          return;
        }
        if(!img.complete){
          await new Promise(function(resolve){
            img.addEventListener('load',resolve,{once:true});
            img.addEventListener('error',resolve,{once:true});
            setTimeout(resolve,3000);
          });
        }
        // Never let a slow photo hang the download: give up on inlining after 8s.
        var ctl=null; try{ ctl=new AbortController(); }catch(_){}
        var res=await Promise.race([
          fetch(src,{mode:'cors',credentials:'omit',signal:ctl?ctl.signal:undefined}).catch(function(){return null;}),
          sleep(8000).then(function(){ try{ if(ctl) ctl.abort(); }catch(_){} return null; })
        ]);
        if(res && res.ok){
          var blob=await Promise.race([res.blob().catch(function(){return null;}), sleep(8000).then(function(){return null;})]);
          if(!blob) throw new Error('photo timeout');
          var dataUrl=await new Promise(function(resolve,reject){
            var fr=new FileReader();
            fr.onload=function(){resolve(fr.result);};
            fr.onerror=reject;
            fr.readAsDataURL(blob);
          });
          img.setAttribute('src', dataUrl);
          img.crossOrigin='anonymous';
        }else{
          img.crossOrigin='anonymous';
        }
      }catch(_){
        try{ img.crossOrigin='anonymous'; }catch(__){}
      }
    }));
  }

  async function blankPdf(worker, pg){
    var J=(global.jspdf && (global.jspdf.jsPDF||global.jspdf.default)) || global.jsPDF;
    if(typeof J==='function'){
      return new J({unit:'in',format:'letter',orientation:pg.orient,compress:true});
    }
    var pdf=await worker.toPdf().get('pdf');
    if(typeof pdf.addPage==='function') pdf.addPage('letter', pg.orient);
    var n=pdf.internal.getNumberOfPages();
    while(n>1){ pdf.deletePage(1); n--; }
    return pdf;
  }


  function sleep(ms){
    return new Promise(function(r){ setTimeout(r, ms); });
  }

  function uniqueUrls(list){
    var out=[], seen={};
    for(var i=0;i<list.length;i++){
      var u=list[i];
      if(!u || seen[u]) continue;
      seen[u]=1;
      out.push(u);
    }
    return out;
  }

  function pdfLibUrls(){
    var urls=[];
    try{ if(global.__agbHtml2pdfSrc) urls.push(String(global.__agbHtml2pdfSrc)); }catch(_){}
    try{
      var scripts=(global.document && global.document.getElementsByTagName('script'))||[];
      for(var i=0;i<scripts.length;i++){
        var src=scripts[i].getAttribute('src')||scripts[i].src||'';
        if(/html2pdf/i.test(src)) urls.push(src);
      }
    }catch(_){}
    function addFromBase(href){
      if(!href) return;
      try{ urls.push(new URL(PDF_LIB_FILE, href).href); }catch(_){}
    }
    try{ addFromBase(global.__agbAppOrigin); }catch(_){}
    try{ addFromBase(global.document && global.document.baseURI); }catch(_){}
    try{
      if(global.opener && !global.opener.closed){
        addFromBase(global.opener.__agbHtml2pdfSrc || global.opener.location.href);
      }
    }catch(_){}
    try{
      if(global.parent && global.parent!==global){
        addFromBase(global.parent.__agbHtml2pdfSrc || global.parent.location.href);
      }
    }catch(_){}
    urls.push(PDF_LIB_CDN);
    return uniqueUrls(urls);
  }

  function injectInlinePdfCode(code){
    if(typeof global.html2pdf==='function') return true;
    if(!code || !global.document) return false;
    try{
      var doc=global.document;
      var existing=doc.getElementById('agbHtml2pdfInline');
      if(existing && existing.parentNode) existing.parentNode.removeChild(existing);
      var s=doc.createElement('script');
      s.id='agbHtml2pdfInline';
      s.text=code;
      (doc.head||doc.documentElement).appendChild(s);
    }catch(_){}
    return typeof global.html2pdf==='function';
  }

  function tryInlinePdfFromHosts(){
    if(typeof global.html2pdf==='function') return true;
    var hosts=[];
    try{ if(global.__agbHtml2pdfCode) hosts.push(global); }catch(_){}
    try{ if(global.opener && !global.opener.closed && global.opener.__agbHtml2pdfCode) hosts.push(global.opener); }catch(_){}
    try{ if(global.parent && global.parent!==global && global.parent.__agbHtml2pdfCode) hosts.push(global.parent); }catch(_){}
    for(var i=0;i<hosts.length;i++){
      try{ if(injectInlinePdfCode(hosts[i].__agbHtml2pdfCode)) return true; }catch(_){}
    }
    return typeof global.html2pdf==='function';
  }

  function loadScriptUrl(url, timeoutMs){
    return new Promise(function(resolve, reject){
      if(!url || !global.document){ reject(new Error('no url')); return; }
      var doc=global.document;
      var s=doc.createElement('script');
      s.src=url;
      s.async=true;
      var done=false;
      var t=setTimeout(function(){
        if(done) return;
        done=true;
        try{ if(s.parentNode) s.parentNode.removeChild(s); }catch(_){}
        reject(new Error('timeout'));
      }, timeoutMs||PDF_WAIT_MS);
      s.onload=function(){ if(done) return; done=true; clearTimeout(t); resolve(url); };
      s.onerror=function(){
        if(done) return;
        done=true;
        clearTimeout(t);
        try{ if(s.parentNode) s.parentNode.removeChild(s); }catch(_){}
        reject(new Error('error'));
      };
      (doc.head||doc.documentElement).appendChild(s);
    });
  }

  async function ensureHtml2pdf(){
    if(typeof global.html2pdf==='function') return true;
    if(global.__agbBlockHtml2pdf) return false;
    if(tryInlinePdfFromHosts()) return true;
    var urls=pdfLibUrls();
    for(var pass=0; pass<PDF_RETRIES; pass++){
      for(var i=0;i<urls.length;i++){
        if(typeof global.html2pdf==='function') return true;
        if(global.__agbBlockHtml2pdf) return false;
        try{ await loadScriptUrl(urls[i], PDF_WAIT_MS); }catch(_){}
        var wait=0;
        while(typeof global.html2pdf!=='function' && wait<20){ await sleep(50); wait++; }
        if(typeof global.html2pdf==='function') return true;
        if(tryInlinePdfFromHosts()) return true;
      }
    }
    var grace=0;
    while(typeof global.html2pdf!=='function' && !global.__agbBlockHtml2pdf && grace<50){
      await sleep(100);
      grace++;
    }
    return typeof global.html2pdf==='function';
  }

  function fallbackPrintPdf(){
    try{ if(typeof fitSheetToOnePrintedPage==='function') fitSheetToOnePrintedPage(); }catch(_){}
    var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    var msg=isIOS
      ? 'The PDF download tool did not load on this phone. The print screen will open instead. Tap the share button, then choose “Save as PDF”.'
      : 'The PDF download tool did not load. The print dialog will open instead. Choose “Save as PDF” as the printer destination.';
    try{ global.alert(msg); }catch(_){}
    try{ global.focus(); global.print(); }catch(_){}
  }

  function patchSheetSaveTimeout(win){
    if(!win || win.__agbSaveTimeoutPatched) return;
    var orig=win.saveSheetEditsNow;
    if(typeof orig!=='function') return;
    win.__agbSaveTimeoutPatched=true;
    win.saveSheetEditsNow=function(){
      var p=orig.apply(win, arguments);
      if(!(p && typeof p.then==='function')) return p;
      var SAVE_MS=win.__agbSaveTimeoutMs||global.__agbSaveTimeoutMs||20000;
      var settled=false;
      var timed=new Promise(function(resolve){
        win.setTimeout(function(){
          if(settled) return;
          try{
            var btn=win.document && win.document.getElementById('sheetSaveBtn');
            if(btn){
              btn.disabled=false;
              var label=btn.textContent||'';
              if(label==='Saving…' || label==='Saving...') btn.textContent='Save Changes';
            }
            if(typeof win.showSheetSaveStatus==='function'){
              win.showSheetSaveStatus('Save is taking too long. The estimator tab may be in the background. Bring that tab back, then press Retry.','err');
            }
            try{ win._sheetSaveRunning=null; }catch(_){}
          }catch(_){}
          resolve(false);
        }, SAVE_MS);
      });
      return Promise.race([
        Promise.resolve(p).then(function(v){ settled=true; return v; }, function(err){ settled=true; throw err; }),
        timed
      ]);
    };
  }

  async function downloadEstimatePdf(){
    var sheet=document.querySelector('.sheet');
    if(!sheet) return;
    if(global.__agbPdfBusy) return;
    global.__agbPdfBusy=true;
    try{ await downloadEstimatePdfNow(sheet); }
    finally{ global.__agbPdfBusy=false; }
  }

  async function downloadEstimatePdfNow(sheet){
    var filename=safeFileName(document.title||'Absolute Garage Builders Estimate')+'.pdf';
    var iframe=null;
    var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    var canvasScale=isIOS?1.5:2;
    try{
      var loaded=await ensureHtml2pdf();
      if(!loaded){
        fallbackPrintPdf();
        return;
      }

      var pg=pageSize();
      try{ if(typeof global.agbFitNoPhotoNotes==='function') global.agbFitNoPhotoNotes(document); }catch(_){}
      iframe=buildCaptureIframe(sheet, pg);
      var idoc=iframe.contentDocument;
      var clone=idoc.querySelector('.sheet')||idoc.getElementById('pdfExportSheet');
      if(!clone) throw new Error('Estimate could not be rendered.');

      await waitImages(idoc);
      await new Promise(function(resolve){requestAnimationFrame(function(){requestAnimationFrame(resolve);});});
      restoreDesignSize(clone, pg, null);
      applyDesign(idoc, pg, null);
      try{ if(typeof global.agbFitNoPhotoNotes==='function') global.agbFitNoPhotoNotes(idoc); }catch(_){}
      void clone.offsetHeight;
      growSheetForNotes(idoc, clone, pg);
      void clone.offsetHeight;
      // Capture the whole sheet: a letter page, or taller when the estimate is long.
      var hIn=measureNaturalIn(idoc, clone, pg);
      applyDesign(idoc, pg, hIn);
      restoreDesignSize(clone, pg, hIn);
      void clone.offsetHeight;

      var ppi=pxPerIn(idoc);
      var fullWidth=Math.round(pg.w*ppi);
      var fullHeight=Math.round(hIn*ppi);
      // Keep the canvas well under the iOS canvas size limit.
      var maxPixels=12000000;
      var areaScale=Math.sqrt(maxPixels/(fullWidth*fullHeight));
      if(areaScale<canvasScale) canvasScale=Math.max(0.5, areaScale);
      iframe.style.width=fullWidth+'px';
      iframe.style.height=fullHeight+'px';

      var crect=clone.getBoundingClientRect();
      var worker=global.html2pdf().set({
        margin:0,
        // No html2pdf page-break spacers: the sheet is one page. (css mode pushed
        // the break-inside:avoid price box below the capture on long sheets.)
        pagebreak:{mode:[]},
        image:{type:'jpeg', quality:0.92},
        html2canvas:{
          scale:canvasScale, useCORS:true, allowTaint:false, backgroundColor:'#ffffff',
          logging:false, scrollX:-crect.left, scrollY:-crect.top, x:0, y:0,
          width:fullWidth, height:fullHeight, windowWidth:fullWidth, windowHeight:fullHeight,
          onclone:function(doc){
            applyDesign(doc, pg, hIn);
            var sh=doc.querySelector('.sheet')||doc.getElementById('pdfExportSheet');
            if(sh) restoreDesignSize(sh, pg, hIn);
            // Not adjusted here: html2canvas's own clone adds its notes-fit sizing, and
            // the capture iframe has already been fitted before the canvas size was set.
          }
        },
        jsPDF:{unit:'in',format:'letter',orientation:pg.orient,compress:true}
      }).from(clone).toCanvas();

      var canvas=await worker.get('canvas');
      if(!canvas || !canvas.width || !canvas.height) throw new Error('Estimate could not be rendered.');

      var imgData;
      try{ imgData=canvas.toDataURL('image/jpeg', 0.92); }
      catch(e){ imgData=canvas.toDataURL('image/jpeg', 0.85); }
      if(!imgData || imgData.length<1000) throw new Error('Incomplete image capture. Try again or use a computer.');

      var pageW=pg.w, pageH=pg.h, margin=SAFE_MARGIN;
      var maxW=pageW-2*margin, maxH=pageH-2*margin;
      // The capture is the designed letter page. Scale it uniformly into the safe inset.
      var widthIn=pageW, heightIn=hIn;
      var fit=Math.min(maxW/widthIn, maxH/heightIn, 1);
      var drawW=widthIn*fit, drawH=heightIn*fit;
      var x=(pageW-drawW)/2, y=(pageH-drawH)/2;

      var pdf=await blankPdf(worker, pg);
      pdf.setFillColor(255,255,255);
      pdf.rect(0,0,pageW,pageH,'F');
      pdf.addImage(imgData, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');

      if(global.__agbPdfCapture){
        global.__agbPdfResult=pdf.output('datauristring');
        global.__agbPdfPages=pdf.internal.getNumberOfPages();
      }else{
        pdf.save(filename);
      }
    }catch(err){
      console.error('PDF download failed:',err);
      var msg=String(err&&err.message?err.message:err);
      alert('Could not download the estimate PDF. '+(
        /png|corrupt|incomplete|memory|taint/i.test(msg)
          ? 'iPad ran out of memory capturing the sheet. Close other tabs and try again, or download from a computer.'
          : msg
      ));
    }finally{
      if(iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
  }

  function bindCaptureClick(win, doc){
    if(win.__agbFitClickBound5) return;
    win.__agbFitClickBound5=true;
    doc.addEventListener('click', function(ev){
      var el=ev.target;
      while(el && el!==doc){
        if(isDownloadPdfControl(el)){
          try{ ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); }catch(_){}
          downloadEstimatePdf();
          return;
        }
        el=el.parentNode;
      }
    }, true);
  }

  function install(win){
    win=win||global;
    var doc=win.document;
    if(!doc) return;
    installPrintCss(doc);
    win.fitSheetToOnePrintedPage=fitSheetToOnePrintedPage;
    win.clearSheetPrintScale=clearSheetPrintScale;
    win.downloadEstimatePdf=downloadEstimatePdf;
    win.__agbSheetFitV=AGB_SHEET_FIT_V;
    try{
      Object.defineProperty(win, 'downloadEstimatePdf', {
        configurable:true, enumerable:true, writable:true, value:downloadEstimatePdf
      });
    }catch(_){
      win.downloadEstimatePdf=downloadEstimatePdf;
    }
    bindDownloadButtons(doc);
    bindCaptureClick(win, doc);
    try{ patchSheetSaveTimeout(win); }catch(_){}
    win.agbEnsureHtml2pdf=ensureHtml2pdf;
    try{ ensureHtml2pdf(); }catch(_){}
    try{
      win.removeEventListener('beforeprint', fitSheetToOnePrintedPage);
      win.removeEventListener('afterprint', clearSheetPrintScale);
    }catch(_){}
    win.addEventListener('beforeprint', fitSheetToOnePrintedPage);
    win.addEventListener('afterprint', clearSheetPrintScale);
  }

  function scheduleInstall(win){
    function go(){ try{ install(win); }catch(_){} }
    var doc=win.document;
    if(doc && doc.readyState==='loading'){
      doc.addEventListener('DOMContentLoaded', go);
    }else{
      go();
    }
    if(win.addEventListener){
      win.addEventListener('load', go);
    }
    try{
      win.setTimeout(go, 0);
      win.setTimeout(go, 250);
    }catch(_){}
  }

  global.agbInstallEstimateSheetFit=install;
  if(global.document){
    scheduleInstall(global);
  }
})(typeof window!=='undefined'?window:this);
