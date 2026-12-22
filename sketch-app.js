/* Absolute Garage Builders — Sketch Drawing (sketch.html). 2026-12-14.
   Hand-drawn concrete / obstruction / proposed site plan / blank sheets: pick an item, draw it, the stroke is cleaned up (straight lines, square corners,
   true circles, joined ends). Every item is saved as typed data (type, geometry, label, dimensions) inside the saved PNG
   (tEXt chunk 'agbSketch'), the same way the Drawing App saves its drawings: bucket job-documents + a job_documents row.
   Concrete sheet -> document_type 'Concrete Sheet'; obstruction sheet -> 'Demolition Sheet' (existing paperwork types). */
(function(){
'use strict';
const R=window.SketchRec;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NS='http://www.w3.org/2000/svg';
const DEG=Math.PI/180;

/* ---------- sheets (same templates, field spots and drawing boxes as Drawing.html) ---------- */
const SHEETS={
 concrete:{name:'Concrete sheet',img:(window.SKETCH_TPL||{}).concrete||'sketch-assets/concrete-template.jpg',w:992,h:1536,draw:{x:494,y:145,w:434,h:1288},docType:'Concrete Sheet',
  fields:{customerName:[112,48,402,30],jobAddress:[145,96,370,30],city:[96,138,323,30],homePhone:[162,176,247,28],workPhone:[159,213,260,28],
   cSizeW:[94,246,56,30],cSizeL:[177,246,78,30],cApronW:[128,272,58,28],cApronL:[188,272,78,28],cGrade:[143,376,58,30],cCode:[139,431,78,30],
   cReturnFL:[220,512,57,30],cReturnFM:[315,512,58,30],cReturnFR:[421,512,52,30],cReturnRL:[220,577,72,30],cReturnRM:[326,577,58,30],cReturnRR:[416,577,59,30],
   cWater:[314,642,72,28],cRetaining:[216,707,175,28],cSideLine:[138,761,95,28],cRearLine:[363,761,83,28],cRidged:[123,873,60,28],cOrCode:[290,873,69,28],
   cSurvey:[148,914,72,28],cWheeling:[170,970,70,28],cServicePadW:[268,1018,54,27],cServicePadL:[363,1018,58,27],cCollect:[159,1069,137,30],cNotes:[42,1140,420,222],
   salesman:[194,1413,208,30],salesPhone:[124,1449,202,30]},
  /* y of the printed underline under each field (measured on the template) - values sit just above it */
  lines:{customerName:73,jobAddress:118,city:155,homePhone:192,workPhone:231,cSizeW:267,cSizeL:267,cApronW:305,cApronL:305,cGrade:396,
   cReturnFL:532,cReturnFR:534,cReturnRL:596,cReturnRR:596,cWater:685,cRetaining:739,cSideLine:790,cRearLine:790,cRidged:895,cOrCode:895,
   cSurvey:944,cWheeling:998,cServicePadW:1054,cServicePadL:1054,salesman:1419,salesPhone:1458},noteLines:{cNotes:[1172,38,6]}},
 obstruction:{name:'Obstruction sheet',img:(window.SKETCH_TPL||{}).obstruction||'sketch-assets/obstruction-template.jpg',w:1024,h:1536,draw:{x:404,y:388,w:582,h:1068},docType:'Demolition Sheet',
  fields:{customerName:[184,167,314,29],jobAddress:[145,201,352,29],city:[77,238,420,29],homePhone:[146,272,352,29],workPhone:[145,309,352,29],
   contractor:[626,178,362,29],salesman:[636,216,350,29],oSizeW:[88,389,67,28],oSizeL:[184,389,67,28],oShed:[203,534,42,28],oWallHeight:[223,610,51,28],oNotes:[532,247,452,82]},
  checks:{wood:[159,425],stucco:[159,449],brick:[159,472],block:[159,496],doubleWall:[182,565],partitions:[182,588],wallHeightBox:[182,611],
   hip:[159,681],gable:[159,704],flat:[159,727],hot:[159,750],shedRoof:[159,773],loft:[216,795],ceiling:[216,818],woodFloor:[165,956],dirt:[165,981]},
  lines:{customerName:184,jobAddress:218,city:254,homePhone:289,workPhone:328,contractor:184,salesman:224,oSizeW:417,oSizeL:417,oShed:559,oWallHeight:630},noteLines:{oNotes:[270,26,3]}},
 /* letter-size sheets drawn by the app itself (no template image). 120 px = 1 printed inch. */
 siteplan:{name:'Proposed site plan',img:'',letter:1,w:1020,h:1320,draw:{x:40,y:140,w:940,h:960},docType:'Site Plan Drawing',docLabel:'Site Plan Drawing',pxf:6,
  fields:{},extra:['spLegal','spStreet','sheetDate','contractor','spNotes']},
 blank:{name:'Blank drawing',img:'',letter:1,w:1020,h:1320,draw:{x:40,y:40,w:940,h:1150},docType:'Other',docLabel:'Blank Drawing (filed under Other)',pxf:12,
  fields:{},extra:['bTitle','sheetDate','bNotes']}
};
const SHARED=[['customerName','Customer name'],['jobAddress','Address'],['city','City'],['homePhone','Phone (home)'],['workPhone','Phone (work)'],['salesman','Sales Consultant'],['salesPhone','Sales Consultant phone']];
const FIELD_LABELS={contractor:'Contractor',cSizeW:'Size W',cSizeL:'Size L',cApronW:'Apron W',cApronL:'Apron L',cGrade:'Grade',cCode:'Code',cReturnFL:'Returns front L',cReturnFM:'Returns front M',cReturnFR:'Returns front R',
 cReturnRL:'Returns rear L',cReturnRM:'Returns rear M',cReturnRR:'Returns rear R',cWater:'Water ledge 4 sides',cRetaining:'Retaining wall',cSideLine:'Side line',cRearLine:'Rear line',cRidged:'Ridged',cOrCode:'Or code',
 cSurvey:'Survey',spLegal:'Legal description (top line)',spStreet:'Street name (top of sheet)',sheetDate:'Date',spNotes:'Notes (title block)',bTitle:'Title',bNotes:'Notes (bottom strip)',cWheeling:'Wheeling',cServicePadW:'Service door pad W',cServicePadL:'Service door pad L',cCollect:'Collect $',cNotes:'Notes',oSizeW:'Size W',oSizeL:'Size L',oShed:'Attached shed',oWallHeight:'Wall height (ft)',oNotes:'Notes'};
const CHECK_LABELS={wood:'Wood',stucco:'Stucco',brick:'Brick',block:'Block',doubleWall:'Double wall',partitions:'Partitions',wallHeightBox:'Wall height',hip:'Hip',gable:'Gable',flat:'Flat',hot:'Hot',shedRoof:'Shed',loft:'Loft',ceiling:'Ceiling',woodFloor:'Wood floor',dirt:'Dirt floor'};
/* same list as Drawing.html DRAWING_SALESMEN */
const SALESMEN={sam:{name:'Sam Barakat',phone:'708-351-6287'},ramsey:{name:'Ramsey',phone:'708-663-0197'},wally:{name:'Wally',phone:'708-205-2882'},tom:{name:'Tom',phone:'708-334-9470'},tomb:{name:'Tom Bartyzel',phone:'224-628-8710'}};

/* ---------- items: what you tap before drawing ---------- */
/* want: how the stroke is cleaned up. conc: concrete thickness source ('slab'|'driveway'|'parkway'|'ask'). stamp: tap places it. */
const ITEMS=[
 {k:'garage',n:'Garage',want:'rect',lab:'GARAGE',conc:'slab',stamp:'box',def:[20,22],box:1},
 {k:'apron',n:'Apron',want:'rect',lab:'APRON',conc:'slab',box:1},
 {k:'driveway',n:'Driveway',want:'rectpoly',lab:'DRIVEWAY',conc:'driveway',box:1},
 {k:'approach',n:'Approach',want:'rectpoly',lab:'APPROACH',conc:'parkway',box:1},
 {k:'sidewalk',n:'Sidewalk',want:'rectpoly',lab:'SIDEWALK',conc:'ask',box:1},
 {k:'slab',n:'Slab / Pad',want:'rectpoly',lab:'SLAB',conc:'ask',box:1},
 {k:'propline',n:'Property Line',want:'line',lab:'PROPERTY LINE'},
 {k:'fence',n:'Fence',want:'line',lab:'FENCE',stamp:'line',def:[20]},
 {k:'house',n:'House',want:'rectpoly',lab:'HOUSE',stamp:'box',def:[30,40],box:1},
 {k:'existing',n:'Existing Structure',want:'rectpoly',lab:'EXISTING STRUCTURE',stamp:'box',def:[20,20],box:1},
 {k:'tree',n:'Tree',want:'circle',lab:'TREE',stamp:'circle',def:[8]},
 {k:'circle',n:'Circle',want:'ellipse',lab:''},
 {k:'line',n:'Line / Shape',want:'auto',lab:''},
 {k:'dimension',n:'Dimension',want:'seg',lab:''},
 {k:'ohdoor',n:'Overhead Door',sym:1,lab:'OH DOOR',def:[16,0.7],door:[16,7]},
 {k:'servicedoor',n:'Service Door',sym:1,lab:'SERVICE DOOR',def:[3,3]},
 {k:'partydoor',n:'Party Door',sym:1,lab:'PARTY DOOR',def:[6,0.6],door:[6,7]},
 {k:'window',n:'Window',sym:1,lab:'WINDOW',def:[3,0.6]},
 {k:'pole',n:'Power Pole',sym:1,lab:'POLE',def:[1.5,1.5]},
 {k:'housecorner',n:'House Corner',sym:1,lab:'HOUSE',def:[12,12]},
 {k:'north',n:'North Arrow',sym:1,lab:'',def:[4.5,6.5],only:['siteplan','blank']},
 {k:'easement',n:'Easement',want:'line',lab:'EASEMENT',only:['siteplan','blank']},
 {k:'street',n:'Street',want:'rectpoly',lab:'STREET',only:['siteplan','blank']},
 {k:'alley',n:'Alley',want:'rectpoly',lab:'PUBLIC ALLEY',only:['siteplan','blank']},
 {k:'sdhalf',n:'Service Door 9-Lite',sym:1,lab:'9-LITE SERVICE DOOR',def:[3,3]},
 {k:'sdfrench',n:'French / Double Door',sym:1,lab:'FRENCH DOORS',def:[6,3]},
 {k:'bush',n:'Bush / Shrub',want:'circle',lab:'BUSH',stamp:'circle',def:[3]},
 {k:'hedge',n:'Shrub Row',want:'line',lab:'SHRUBS',stamp:'line',def:[12]},
 {k:'gate',n:'Gate',want:'line',lab:'GATE',stamp:'line',def:[4]},
 {k:'patio',n:'Patio',want:'rectpoly',lab:'PATIO',conc:'ask',box:1},
 {k:'shed',n:'Shed',want:'rectpoly',lab:'SHED',stamp:'box',def:[8,10],box:1},
 {k:'demo',n:'Existing Garage (Demo)',want:'rectpoly',lab:'EXISTING GARAGE - DEMO',stamp:'box',def:[20,20],box:1},
 {k:'meter',n:'Meter',sym:1,lab:'METER',def:[1.5,1.5]},
 {k:'ac',n:'A/C Unit',sym:1,lab:'A/C',def:[3,3]},
 {k:'text',n:'Text',lab:''},
 {k:'free',n:'Freehand',want:'free',lab:''}
];
const IT={};ITEMS.forEach(i=>IT[i.k]=i);
const CONC_KEYS=ITEMS.filter(i=>i.conc).map(i=>i.k);
const ICON={
 garage:'<rect x="4" y="3" width="18" height="14" fill="none" stroke="#111" stroke-width="2"/><line x1="8" y1="17" x2="18" y2="17" stroke="#111" stroke-width="4"/>',
 apron:'<rect x="3" y="7" width="20" height="7" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/>',
 driveway:'<path d="M9 2 L17 2 L17 18 L9 18Z" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/>',
 approach:'<path d="M5 4 L21 4 L24 16 L2 16Z" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/>',
 sidewalk:'<rect x="2" y="8" width="22" height="5" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/><line x1="9" y1="8" x2="9" y2="13" stroke="#111"/><line x1="16" y1="8" x2="16" y2="13" stroke="#111"/>',
 slab:'<rect x="5" y="4" width="16" height="12" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/>',
 propline:'<line x1="2" y1="10" x2="24" y2="10" stroke="#111" stroke-width="2" stroke-dasharray="6 2 2 2"/>',
 fence:'<line x1="2" y1="10" x2="24" y2="10" stroke="#111" stroke-width="1.6"/><path d="M6 7l3 6M9 7l-3 6M15 7l3 6M18 7l-3 6" stroke="#111" stroke-width="1.4"/>',
 house:'<path d="M4 9 L13 2 L22 9 L22 18 L4 18Z" fill="none" stroke="#111" stroke-width="1.8"/>',
 existing:'<rect x="4" y="3" width="18" height="14" fill="none" stroke="#b91c1c" stroke-width="2" stroke-dasharray="4 2"/><path d="M4 3L22 17M22 3L4 17" stroke="#b91c1c" stroke-width="1.2"/>',
 tree:'<circle cx="13" cy="10" r="7" fill="none" stroke="#166534" stroke-width="2"/><circle cx="13" cy="10" r="1.5" fill="#166534"/>',
 circle:'<circle cx="13" cy="10" r="7" fill="none" stroke="#111" stroke-width="2"/>',
 line:'<line x1="3" y1="16" x2="23" y2="4" stroke="#111" stroke-width="2"/>',
 dimension:'<line x1="3" y1="10" x2="23" y2="10" stroke="#111" stroke-width="1.4"/><path d="M3 6v8M23 6v8" stroke="#111" stroke-width="1.4"/>',
 ohdoor:'<rect x="3" y="12" width="20" height="4" fill="#111"/><line x1="3" y1="4" x2="3" y2="16" stroke="#111"/><line x1="23" y1="4" x2="23" y2="16" stroke="#111"/>',
 servicedoor:'<line x1="6" y1="17" x2="6" y2="4" stroke="#111" stroke-width="2"/><path d="M6 4 A13 13 0 0 1 19 17" fill="none" stroke="#111" stroke-width="1.2"/><line x1="2" y1="17" x2="24" y2="17" stroke="#111"/>',
 partydoor:'<rect x="7" y="12" width="12" height="3" fill="#111"/><line x1="7" y1="7" x2="7" y2="15" stroke="#111"/><line x1="19" y1="7" x2="19" y2="15" stroke="#111"/>',
 window:'<rect x="4" y="8" width="18" height="5" fill="#fff" stroke="#111" stroke-width="1.6"/><line x1="4" y1="10.5" x2="22" y2="10.5" stroke="#111"/>',
 pole:'<circle cx="13" cy="10" r="6" fill="none" stroke="#111" stroke-width="1.8"/><path d="M9 6l8 8M17 6l-8 8" stroke="#111" stroke-width="1.4"/>',
 housecorner:'<path d="M5 18 L5 4 L22 4" fill="none" stroke="#111" stroke-width="3"/>',
 text:'<text x="13" y="16" text-anchor="middle" font-size="16" font-weight="900" font-family="Arial" fill="#111">T</text>',
 north:'<path d="M13 1 L19 18 L13 13 L7 18Z" fill="#111"/>',
 easement:'<line x1="2" y1="10" x2="24" y2="10" stroke="#0369a1" stroke-width="2" stroke-dasharray="5 3"/>',
 street:'<rect x="2" y="5" width="22" height="10" fill="#e5e7eb" stroke="#111" stroke-width="1.4"/><line x1="4" y1="10" x2="22" y2="10" stroke="#111" stroke-dasharray="3 2"/>',
 alley:'<rect x="2" y="6" width="22" height="8" fill="#f3f4f6" stroke="#111" stroke-width="1.4"/>',
 sdhalf:'<line x1="6" y1="17" x2="6" y2="4" stroke="#111" stroke-width="2"/><path d="M6 4 A13 13 0 0 1 19 17" fill="none" stroke="#111" stroke-width="1.2"/><rect x="8" y="6" width="5" height="5" fill="none" stroke="#111" stroke-width=".9"/><line x1="2" y1="17" x2="24" y2="17" stroke="#111"/>',
 sdfrench:'<path d="M3 17 L3 8 M23 17 L23 8" stroke="#111" stroke-width="2"/><path d="M3 8 A9 9 0 0 1 12 17 M23 8 A9 9 0 0 0 14 17" fill="none" stroke="#111" stroke-width="1.2"/><line x1="1" y1="17" x2="25" y2="17" stroke="#111"/>',
 bush:'<path d="M13 4 a3 3 0 0 1 5 2 a3 3 0 0 1 1 5 a3 3 0 0 1 -3 4 a3 3 0 0 1 -5 0 a3 3 0 0 1 -4 -3 a3 3 0 0 1 1 -5 a3 3 0 0 1 5 -3z" fill="rgba(22,101,52,.15)" stroke="#166534" stroke-width="1.5"/>',
 hedge:'<circle cx="6" cy="10" r="4" fill="none" stroke="#166534" stroke-width="1.5"/><circle cx="13" cy="10" r="4" fill="none" stroke="#166534" stroke-width="1.5"/><circle cx="20" cy="10" r="4" fill="none" stroke="#166534" stroke-width="1.5"/>',
 gate:'<line x1="2" y1="12" x2="8" y2="12" stroke="#111" stroke-width="1.6"/><line x1="18" y1="12" x2="24" y2="12" stroke="#111" stroke-width="1.6"/><path d="M8 12 L17 5" stroke="#111" stroke-width="2"/><path d="M17 5 A11 11 0 0 1 18 12" fill="none" stroke="#111" stroke-dasharray="2 2"/>',
 patio:'<rect x="4" y="4" width="18" height="12" fill="#cbd5e1" stroke="#111" stroke-width="1.6"/><path d="M4 10h18M13 4v12" stroke="#111" stroke-width=".8"/>',
 shed:'<rect x="6" y="5" width="14" height="11" fill="none" stroke="#111" stroke-width="1.8"/><path d="M6 5 L13 1 L20 5" fill="none" stroke="#111" stroke-width="1.2"/>',
 demo:'<rect x="4" y="3" width="18" height="14" fill="none" stroke="#b91c1c" stroke-width="2" stroke-dasharray="4 2"/><path d="M4 3L22 17M22 3L4 17" stroke="#b91c1c" stroke-width="1.6"/>',
 meter:'<rect x="8" y="5" width="10" height="10" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="13" y="13.5" text-anchor="middle" font-size="8" font-weight="900" font-family="Arial">M</text>',
 ac:'<rect x="6" y="3" width="14" height="14" fill="#fff" stroke="#111" stroke-width="1.6"/><circle cx="13" cy="10" r="5" fill="none" stroke="#111" stroke-width="1.2"/><path d="M13 5v10M8 10h10" stroke="#111" stroke-width=".8"/>',
 free:'<path d="M2 14 C6 2, 10 20, 14 9 S 22 4, 24 12" fill="none" stroke="#111" stroke-width="2"/>'
};

/* ---------- state ---------- */
const st={sheet:'concrete',item:'garage',tool:'draw',scale:.5,tx:0,ty:0,sel:null,
  sheets:{concrete:{objects:[],history:[],future:[],pxf:12},obstruction:{objects:[],history:[],future:[],pxf:12},siteplan:{objects:[],history:[],future:[],pxf:6},blank:{objects:[],history:[],future:[],pxf:12}},
  fields:{},checks:{},showConcrete:true,grid:false,snap:true,lens:false,fingerPan:false};
let jobId=new URLSearchParams(location.search).get('jobId')||'';
const S=()=>st.sheets[st.sheet];
const SH=()=>SHEETS[st.sheet];
const pxf=()=>S().pxf||SH().pxf||12;
const itemsFor=k=>ITEMS.filter(i=>!i.only||i.only.includes(k));
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);

/* ---------- feet / inches ---------- */
function fmtFt(ft){if(ft==null||!isFinite(ft))return'';let i=Math.round(ft*12);const neg=i<0;i=Math.abs(i);return(neg?'-':'')+Math.floor(i/12)+"'"+(i%12?'-'+(i%12)+'"':'');}
function parseFt(s){s=String(s||'').trim().toLowerCase().replace(/[’′]/g,"'").replace(/[”″]/g,'"');if(!s)return null;
 let m=s.match(/^(-?\d+(?:\.\d+)?)\s*(?:'|ft|feet)?\s*[- ]?\s*(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?$/);if(m&&/['\s-]|ft/.test(s))return +m[1]+(+m[2])/12;
 m=s.match(/^(-?\d+(?:\.\d+)?)\s*(?:'|ft|feet)?$/);if(m)return +m[1];
 m=s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)$/);if(m)return +m[1]/12;return null;}
function parseWxL(s){const m=String(s||'').toLowerCase().replace(/×/g,'x').replace(/\bby\b/g,'x').split('x');if(m.length!==2)return null;const a=parseFt(m[0]),b=parseFt(m[1]);return a>0&&b>0?[a,b]:null}

/* ---------- concrete math ---------- */
let CITY={};
fetch('sketch-assets/city-concrete.json?v=1').then(r=>r.json()).then(j=>{CITY=j.cities||{};renderAll()}).catch(()=>{});
function cityKey(){const c=String(st.fields.city||'').trim().replace(/^(city|village|town) of\s+/i,'').replace(/,?\s*(il|illinois)\.?\s*(\d{5})?$/i,'').trim().toLowerCase();return Object.keys(CITY).find(k=>k.toLowerCase()===c)||null}
function defaultThk(o){const it=IT[o.type];if(!it||!it.conc)return null;const ck=cityKey(),cc=ck?CITY[ck]:null;
 if(it.conc==='slab'){if(cc&&cc.slab)return{v:cc.slab,src:ck+' city code (estimator)'};return{v:4,src:'Drawing App concrete sheet default'};}
 if(it.conc==='driveway'&&cc&&cc.driveway)return{v:cc.driveway,src:ck+' city code driveway (estimator)'};
 if(it.conc==='parkway'&&cc&&cc.parkway)return{v:cc.parkway,src:ck+' city code parkway (estimator)'};
 return null;}
function objDims(o){const p=pxf();
 if(o.g==='box'){const w=o.dimW!=null?o.dimW:o.w/p,h=o.dimL!=null?o.dimL:o.h/p;return{w,h,typed:o.dimW!=null&&o.dimL!=null}}
 return null;}
/* square feet only from what the user typed (no automatic measuring) */
function objArea(o){if(o.sfTyped>0)return{sf:o.sfTyped,typed:true};
 if(o.g==='box'){if(o.dimW==null||o.dimL==null)return null;const a=o.form==='ellipse'?Math.PI/4*o.dimW*o.dimL:o.dimW*o.dimL;return{sf:a,typed:true}}
 if(o.g==='pts'&&o.closed&&o.pts.length===4&&o.segDims&&[0,1,2,3].every(i=>o.segDims[i]>0)){const s=o.segDims;return{sf:(s[0]+s[2])/2*((s[1]+s[3])/2),typed:true}}
 return null;}
function concreteRows(){const out=[];(S().objects||[]).forEach(o=>{if(!CONC_KEYS.includes(o.type))return;const a=objArea(o);if(!a)return;
  const t=o.thk!=null&&o.thk>0?{v:o.thk,src:'entered'}:defaultThk(o);const sf=a.sf;const cy=t?sf*(t.v/12)/27:null;
  out.push({o,name:(o.label||IT[o.type].lab||IT[o.type].n),dims:o.g==='box'?objDims(o):null,sf,typed:a.typed,thk:t,cy});});return out;}
const r2=v=>Math.round(v*100)/100;

/* ---------- geometry helpers ---------- */
function boxCorners(o){return R.boxCorners(o)}
function anchorsAndSegs(exceptId){const A=[],Sg=[];(S().objects||[]).forEach(o=>{if(o.id===exceptId)return;
  if(o.g==='pts'&&o.curve){A.push(o.pts[0],o.pts[o.pts.length-1])}
  else if(o.g==='pts'&&o.type!=='free'&&o.type!=='dimension'){const p=o.pts,cc=o.closed?centroid(o):null;p.forEach(q=>A.push(q));for(let i=0;i<p.length-1;i++)Sg.push(Object.assign([p[i],p[i+1]],{c:cc}));if(o.closed&&p.length>2)Sg.push(Object.assign([p[p.length-1],p[0]],{c:cc}));}
  else if(o.g==='box'&&(o.form==='rect'||o.type==='housecorner')){const c=boxCorners(o);if(o.type==='housecorner'){A.push(c[3],c[0],c[1]);Sg.push([c[3],c[0]],[c[0],c[1]]);}else{c.forEach(q=>A.push(q));for(let i=0;i<4;i++)Sg.push(Object.assign([c[i],c[(i+1)%4]],{c:[o.cx,o.cy]}));}}
 });return{A,Sg};}
function toLocal(o,p){return R.rot(p,[o.cx,o.cy],-(o.rot||0))}
function hitTest(p,tol){const objs=S().objects;for(const t of[0,tol]){for(let i=objs.length-1;i>=0;i--){const o=objs[i];if(hitObj(o,p,t))return o}}return null}
function hitObj(o,p,tol){
 if(o.g==='box'){const q=toLocal(o,p);const dx=Math.abs(q[0]-o.cx),dy=Math.abs(q[1]-o.cy);
   if(o.form==='ellipse'){const rx=o.w/2+tol,ry=o.h/2+tol;return(dx*dx)/(rx*rx)+(dy*dy)/(ry*ry)<=1}
   if(o.type==='text'){return dx<=o.w/2+tol&&dy<=o.h/2+tol}
   return dx<=o.w/2+tol&&dy<=o.h/2+tol;}
 if(o.g==='pts'){const p2=o.pts;for(let i=0;i<p2.length-1;i++)if(R.segDist(p,p2[i],p2[i+1]).d<=tol)return true;
   if(o.closed&&p2.length>2){if(R.segDist(p,p2[p2.length-1],p2[0]).d<=tol)return true;if(insidePoly(p,p2))return true}}
 return false;}
function insidePoly(p,v){let c=false;for(let i=0,j=v.length-1;i<v.length;j=i++){if(((v[i][1]>p[1])!==(v[j][1]>p[1]))&&(p[0]<(v[j][0]-v[i][0])*(p[1]-v[i][1])/(v[j][1]-v[i][1])+v[i][0]))c=!c}return c}
function centroid(o){if(o.g==='box')return[o.cx,o.cy];const p=o.pts;if(o.closed&&p.length>2){let a=0,cx=0,cy=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],f=q[0]*r[1]-r[0]*q[1];a+=f;cx+=(q[0]+r[0])*f;cy+=(q[1]+r[1])*f}if(Math.abs(a)>1e-6)return[cx/(3*a),cy/(3*a)];}
 let x=0,y=0;p.forEach(q=>{x+=q[0];y+=q[1]});return[x/p.length,y/p.length]}

/* ---------- rendering (one SVG; the same markup is used for the on-screen sheet and the export) ---------- */
const FONT='Arial,Helvetica,sans-serif';
let _mctx=null;function textW(t,fs,wt){if(!_mctx)_mctx=document.createElement('canvas').getContext('2d');_mctx.font=(wt||800)+' '+fs+'px Arial';return _mctx.measureText(String(t)).width}
function defs(){return '<defs><clipPath id="drawClip"><rect x="'+SH().draw.x+'" y="'+SH().draw.y+'" width="'+SH().draw.w+'" height="'+SH().draw.h+'"/></clipPath>'+
 '<pattern id="hHouse" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#94a3b8" stroke-width="1.4"/></pattern>'+
 '<pattern id="hExist" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="12" stroke="#ef4444" stroke-width="1.2"/></pattern>'+
 '<pattern id="hConc" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#eef0f3"/><circle cx="2" cy="2" r=".9" fill="#94a3b8"/><circle cx="6.5" cy="6" r=".7" fill="#94a3b8"/></pattern></defs>';}
function txt(x,y,s,o){o=o||{};const fs=o.fs||15,anchor=o.anchor||'middle';return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" font-family="'+FONT+'" font-size="'+fs+'" font-weight="'+(o.wt||800)+'" text-anchor="'+anchor+'" fill="'+(o.fill||'#111')+'"'+(o.halo===false?'':' stroke="#fff" stroke-width="'+(o.hw||4)+'" stroke-linejoin="round" paint-order="stroke"')+(o.rot?' transform="rotate('+o.rot.toFixed(2)+' '+x.toFixed(1)+' '+y.toFixed(1)+')"':'')+(o.fit?' textLength="'+o.fit.toFixed(1)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+E(s)+'</text>';}
function sheetDate(){return String(st.fields.sheetDate||'').trim()||new Date().toLocaleDateString('en-US')}
function addrLine(){return [st.fields.jobAddress,st.fields.city].map(v=>String(v||'').trim()).filter(Boolean).join(', ')}
function fitTxt(x,y,v,w,o){o=o||{};const fs=o.fs||16,wt=o.wt||800;const tw=textW(v,fs,wt);return txt(x,y,v,Object.assign({halo:false,fit:tw>w?w:0},o,{fs,wt}))}
function cell(x,y,w,h,k,v){let s='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#111" stroke-width="1.5"/>';s+=txt(x+6,y+13,k,{fs:10,wt:800,anchor:'start',halo:false,fill:'#475569'});const ly=y+h-7;if(k)s+='<line x1="'+(x+8)+'" y1="'+ly+'" x2="'+(x+w-8)+'" y2="'+ly+'" stroke="#94a3b8" stroke-width="1"/>';if(v)s+=lineVal(x+9,ly,v,w-18,{fs:17,wt:800});return s}
function chromeSVG(){const sh=SH();if(!sh.letter)return '';const d=sh.draw;let s='<rect x="0" y="0" width="'+sh.w+'" height="'+sh.h+'" fill="#fff"/><rect x="24" y="24" width="'+(sh.w-48)+'" height="'+(sh.h-48)+'" fill="none" stroke="#111" stroke-width="3"/>';
 s+='<rect x="'+d.x+'" y="'+d.y+'" width="'+d.w+'" height="'+d.h+'" fill="none" stroke="#111" stroke-width="1"/>';
 const ftIn=r2(120/pxf());
 if(st.sheet==='siteplan'){
  s+=txt(sh.w/2,66,'PROPOSED SITE PLAN',{fs:30,wt:900,halo:false});
  s+=fitTxt(sh.w/2,92,String(st.fields.spLegal||'').trim().toUpperCase()||'LOT ___ IN BLOCK ___ IN ____________ SUBDIVISION',900,{fs:14,wt:700});
  const street=String(st.fields.spStreet||'').trim().toUpperCase();
  s+=txt(sh.w/2,116,'SCALE: 1" = '+ftIn+"' (when printed on letter paper)"+(street?'   •   STREET: '+street:''),{fs:13,wt:700,halo:false});
  const y=1112,h=168;
  s+='<rect x="40" y="'+y+'" width="520" height="'+h+'" fill="#fff" stroke="#111" stroke-width="1.5"/>'+txt(48,y+16,'NOTES',{fs:11,wt:900,anchor:'start',halo:false,fill:'#475569'});
  const notes=String(st.fields.spNotes||'').trim();if(notes)wrap(notes,500,15).slice(0,7).forEach((ln,i)=>{s+=txt(50,y+38+i*19,ln,{fs:15,wt:700,anchor:'start',halo:false})});
  const x=576,w=404;s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="28" fill="#0f274b"/>'+txt(x+w/2,y+20,'PROPOSED SITE PLAN',{fs:15,wt:900,halo:false,fill:'#fff'});
  const rows=[['CUSTOMER',st.fields.customerName],['ADDRESS',addrLine()],['DATE',sheetDate()],[salesTitleLabel(true),st.fields.salesman],['CONTRACTOR',String(st.fields.contractor||'').trim()||'Absolute Garage Builders']];
  rows.forEach((r,i)=>{s+=cell(x,y+28+i*28,w,28,'',null);const dx=(i===3&&r[0]==='SALES CONSULTANT')?26:0;s+=txt(x+8,y+28+i*28+19,r[0],{fs:11,wt:900,anchor:'start',halo:false,fill:'#475569'});const ly=y+28+i*28+22;s+='<line x1="'+(x+108+dx)+'" y1="'+ly+'" x2="'+(x+w-8)+'" y2="'+ly+'" stroke="#94a3b8" stroke-width="1"/>';const v=String(r[1]||'').trim();if(v)s+=lineVal(x+109+dx,ly+1,v,w-118-dx,{fs:15,wt:800});s+='<line x1="'+(x+100+dx)+'" y1="'+(y+28+i*28)+'" x2="'+(x+100+dx)+'" y2="'+(y+56+i*28)+'" stroke="#111"/>'});
 }else{
  const y=1206,h=74;const cols=[[40,210,'TITLE',String(st.fields.bTitle||'').trim().toUpperCase()||'DRAWING'],[250,250,'CUSTOMER',st.fields.customerName],[500,330,'ADDRESS',addrLine()],[830,150,'DATE',sheetDate()]];
  cols.forEach(c=>{s+=cell(c[0],y,c[1],h/2+6,c[2],String(c[3]||'').trim())});
  const notes=String(st.fields.bNotes||'').trim();s+=cell(40,y+h/2+6,940,h/2-6,'',null);s+=txt(48,y+h-12,'NOTES',{fs:10,wt:900,anchor:'start',halo:false,fill:'#475569'});s+='<line x1="98" y1="'+(y+h-7)+'" x2="972" y2="'+(y+h-7)+'" stroke="#94a3b8" stroke-width="1"/>';if(notes)s+=lineVal(100,y+h-7,notes.replace(/\s+/g,' '),870,{fs:14,wt:700});
  s+=txt(d.x+d.w-6,d.y+d.h+12,'SCALE: 1" = '+ftIn+"'",{fs:10,wt:700,anchor:'end',halo:false,fill:'#475569'});
 }
 return s;}
function fieldsSVG(){const sh=SH();let s='';
 if(st.sheet==='obstruction')s+='<rect x="686" y="147" width="250" height="21" fill="#fff"/>';
 Object.entries(sh.fields).forEach(([id,b])=>{let v=String(st.fields[id]==null?'':st.fields[id]).trim();
   let bb=b; if(id==='salesman'&&!salesLabelIsSam(st.fields.salesman)){ if(st.sheet==='obstruction') bb=[b[0]+62,b[1],b[2]-62,b[3]]; else if(st.sheet==='concrete') bb=[b[0]+72,b[1],b[2]-72,b[3]]; }
   if(id==='contractor'&&!v)v='Absolute Garage Builders';
   if(id==='cCollect'&&v){v='COLLECT '+(/^\$/.test(v.replace(/^collect\s*/i,''))?'':'$')+v.replace(/^collect\s*/i,'')}
   if(!v)return;const [x,y,w,h]=bb;
   const nl=sh.noteLines&&sh.noteLines[id];
   if(nl){const [y0,lh,max]=nl,fs=17,ind=id==='oNotes'?84:0;const lines=wrapFirst(v,w-12,fs,ind);lines.slice(0,max).forEach((ln,i)=>{s+=fitTxt(x+6+(i===0?ind:0),y0+i*lh-5,ln,w-12-(i===0?ind:0),{fs,anchor:'start'})});return;}
   s+=lineVal(x+6,(sh.lines&&sh.lines[id])||(y+h-3),v,w-10,{gap:3,center:w<=100});});
 if(sh.checks)Object.entries(sh.checks).forEach(([k,xy])=>{if(st.checks[k])s+=txt(xy[0]+12,xy[1]+18,'X',{fs:20,wt:900,halo:false})});
 return s;}
/* a filled-in value sitting ON its underline: left-aligned, baseline just above the line, shrunk to fit when long */
function lineVal(x,lineY,v,w,o){o=o||{};let fs=o.fs||20;const wt=o.wt||900,min=o.min||12;const tw=textW(v,fs,wt);if(tw>w)fs=Math.max(min,Math.floor(fs*w/tw*10)/10);const gap=o.gap==null?5:o.gap;return txt(o.center?x+w/2:x,lineY-gap,v,{fs,wt,anchor:o.center?'middle':'start',halo:false,fill:o.fill,fit:textW(v,fs,wt)>w?w:0})}
function wrapFirst(t,w,fs,ind){if(!ind)return wrap(t,w,fs);const words=String(t).split(/\s+/);let first='';while(words.length&&textW((first?first+' ':'')+words[0],fs,800)<=w-ind)first=(first?first+' ':'')+words.shift();return [first].concat(words.length?wrap(words.join(' '),w,fs):[])}
function wrap(t,w,fs){const out=[];String(t).split(/\n/).forEach(par=>{let line='';par.split(/\s+/).forEach(wd=>{const tr=line?line+' '+wd:wd;if(textW(tr,fs,800)>w&&line){out.push(line);line=wd}else line=tr});out.push(line)});return out}
function styleOf(o){const t=o.type;
 if(t==='garage')return{st:'#111',sw:3.5,fill:'rgba(15,39,75,.05)'};
 if(CONC_KEYS.includes(t))return{st:'#111',sw:2.4,fill:'url(#hConc)'};
 if(t==='house')return{st:'#111',sw:3,fill:'url(#hHouse)'};
 if(t==='existing'||t==='demo')return{st:'#b91c1c',sw:2.6,fill:'url(#hExist)',dash:'10 6'};
 if(t==='bush')return{st:'#166534',sw:2,fill:'rgba(22,101,52,.12)',dash:'5 3'};
 if(t==='hedge')return{st:'#166534',sw:1.4,fill:'none'};
 if(t==='gate')return{st:'#111',sw:3,fill:'none',dash:'10 5'};
 if(t==='shed')return{st:'#111',sw:2.6,fill:'none'};
 if(t==='propline')return{st:'#111',sw:2.2,fill:'none',dash:'18 6 4 6'};
 if(t==='fence')return{st:'#111',sw:1.8,fill:'none'};
 if(t==='tree')return{st:'#166534',sw:2.4,fill:'rgba(22,101,52,.08)'};
 if(t==='dimension')return{st:'#111',sw:1.3,fill:'none'};
 if(t==='free')return{st:'#111',sw:2.2,fill:'none'};
 if(t==='easement')return{st:'#0369a1',sw:2,fill:'none',dash:'12 6'};
 if(t==='street')return{st:'#111',sw:2,fill:'rgba(229,231,235,.6)'};
 if(t==='alley')return{st:'#111',sw:1.8,fill:'rgba(243,244,246,.7)'};
 return{st:'#111',sw:2.4,fill:'none'};}
function ptsPath(p,closed){return 'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L')+(closed?' Z':'')}
function segLen(o,i){const p=o.pts,a=p[i],b=p[(i+1)%p.length];const typed=o.segDims&&o.segDims[i];return typed!=null?typed:R.D(a,b)/pxf()}
function lineLabels(o){let s='';const p=o.pts,n=p.length,segs=o.closed?n:n-1;const showLen=(st.lens&&['propline','fence','line','dimension','easement'].includes(o.type))||(o.segDims&&o.segDims.some(v=>v!=null));
 let longest=0,li=0;for(let i=0;i<segs;i++){const L=R.D(p[i],p[(i+1)%n]);if(L>longest){longest=L;li=i}}
 for(let i=0;i<segs;i++){const a=p[i],b=p[(i+1)%n],L=R.D(a,b);if(L<26)continue;let an=Math.atan2(b[1]-a[1],b[0]-a[0])/DEG;if(an>90)an-=180;if(an<-90)an+=180;
   const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=Math.sin(an*DEG),ny=-Math.cos(an*DEG);const off=o.type==='dimension'?-6:-7;
   const parts=[];if(i===li&&(o.label||IT[o.type].lab))parts.push(o.label||IT[o.type].lab);
   const typed=o.segDims&&o.segDims[i]!=null;if(showLen||typed)parts.push(fmtFt(segLen(o,i)));
   if(parts.length)s+=txt(mx-nx*off,my-ny*off,parts.join('  '),{fs:o.type==='dimension'?14:13,rot:an});}
 return s;}
function symSVG(o){const w=o.w,t=o.type;let h=o.h;let s='';
 if(t==='ohdoor'||t==='partydoor'){h=Math.min(h,(t==='ohdoor'?0.9:0.75)*pxf()+2);s+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="#111"/><line x1="'+(-w/2)+'" y1="'+(-h/2-6)+'" x2="'+(-w/2)+'" y2="'+(h/2)+'" stroke="#111" stroke-width="1.5"/><line x1="'+(w/2)+'" y1="'+(-h/2-6)+'" x2="'+(w/2)+'" y2="'+(h/2)+'" stroke="#111" stroke-width="1.5"/>';}
 else if(t==='sdfrench'){const c='#111',lw=w/2;s+='<line x1="'+(-w/2)+'" y1="'+(h/2)+'" x2="'+(w/2)+'" y2="'+(h/2)+'" stroke="#fff" stroke-width="5"/>';
   s+='<line x1="'+(-w/2)+'" y1="'+(h/2)+'" x2="'+(-w/2)+'" y2="'+(h/2-lw)+'" stroke="'+c+'" stroke-width="2.4"/><path d="M'+(-w/2)+' '+(h/2-lw)+' A'+lw+' '+lw+' 0 0 1 0 '+(h/2)+'" fill="none" stroke="'+c+'" stroke-width="1.3" stroke-dasharray="4 3"/>';
   s+='<line x1="'+(w/2)+'" y1="'+(h/2)+'" x2="'+(w/2)+'" y2="'+(h/2-lw)+'" stroke="'+c+'" stroke-width="2.4"/><path d="M'+(w/2)+' '+(h/2-lw)+' A'+lw+' '+lw+' 0 0 0 0 '+(h/2)+'" fill="none" stroke="'+c+'" stroke-width="1.3" stroke-dasharray="4 3"/>';
   s+='<line x1="'+(-w/2-3)+'" y1="'+(h/2-5)+'" x2="'+(-w/2-3)+'" y2="'+(h/2+5)+'" stroke="'+c+'" stroke-width="2"/><line x1="'+(w/2+3)+'" y1="'+(h/2-5)+'" x2="'+(w/2+3)+'" y2="'+(h/2+5)+'" stroke="'+c+'" stroke-width="2"/>';}
 else if(t==='meter'){s+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#111" stroke-width="1.8"/>'+txt(0,h*0.3,'M',{fs:Math.max(8,h*0.75),wt:900,halo:false});}
 else if(t==='ac'){const r=Math.min(w,h)/2*0.75;s+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#111" stroke-width="2"/><circle r="'+r+'" fill="none" stroke="#111" stroke-width="1.4"/><path d="M0 '+(-r)+'V'+r+'M'+(-r)+' 0H'+r+'" stroke="#111" stroke-width="1"/>';}
 else if(t==='servicedoor'||t==='sdhalf'){const c='#111';s+='<line x1="'+(-w/2)+'" y1="'+(h/2)+'" x2="'+(w/2)+'" y2="'+(h/2)+'" stroke="#fff" stroke-width="5"/>';
   s+='<line x1="'+(-w/2)+'" y1="'+(h/2)+'" x2="'+(-w/2)+'" y2="'+(-h/2)+'" stroke="'+c+'" stroke-width="2.4"/><path d="M'+(-w/2)+' '+(-h/2)+' A'+w+' '+h+' 0 0 1 '+(w/2)+' '+(h/2)+'" fill="none" stroke="'+c+'" stroke-width="1.3" stroke-dasharray="4 3"/>';
   s+='<line x1="'+(-w/2-3)+'" y1="'+(h/2-5)+'" x2="'+(-w/2-3)+'" y2="'+(h/2+5)+'" stroke="'+c+'" stroke-width="2"/><line x1="'+(w/2+3)+'" y1="'+(h/2-5)+'" x2="'+(w/2+3)+'" y2="'+(h/2+5)+'" stroke="'+c+'" stroke-width="2"/>';
   }
 if(t==='sdhalf'){const g=Math.min(w,h)*0.32,x0=-w/2+3,y0=-h/2+h*0.18;for(let i=0;i<3;i++)for(let j=0;j<3;j++)s+='<rect x="'+(x0+i*g/3)+'" y="'+(y0+j*g/3)+'" width="'+(g/3)+'" height="'+(g/3)+'" fill="none" stroke="#111" stroke-width=".8"/>';}
 else if(t==='window'){s+='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#111" stroke-width="1.6"/><line x1="'+(-w/2)+'" y1="0" x2="'+(w/2)+'" y2="0" stroke="#111" stroke-width="1"/>';}
 else if(t==='pole'){const r=w/2;s+='<circle cx="0" cy="0" r="'+r+'" fill="#fff" stroke="#111" stroke-width="2"/><path d="M'+(-r*.7)+' '+(-r*.7)+'L'+(r*.7)+' '+(r*.7)+'M'+(r*.7)+' '+(-r*.7)+'L'+(-r*.7)+' '+(r*.7)+'" stroke="#111" stroke-width="1.6"/>';}
 else if(t==='north'){s+='<path d="M0 '+(-h/2+h*0.18)+' L'+(w/2)+' '+(h/2)+' L0 '+(h/2-h*0.22)+' L'+(-w/2)+' '+(h/2)+'Z" fill="#111"/>'+txt(0,-h/2+h*0.13,'N',{fs:Math.max(12,h*0.22),wt:900});}
 else if(t==='housecorner'){s+='<path d="M'+(-w/2)+' '+(h/2)+' L'+(-w/2)+' '+(-h/2)+' L'+(w/2)+' '+(-h/2)+'" fill="none" stroke="#111" stroke-width="3.5" stroke-linejoin="miter"/>';
   s+='<path d="M'+(-w/2)+' '+(h/2)+' L'+(-w/2)+' '+(-h/2)+' L'+(w/2)+' '+(-h/2)+' L'+(w/2)+' '+(-h/2-14)+' L'+(-w/2-14)+' '+(-h/2-14)+' L'+(-w/2-14)+' '+(h/2)+'Z" fill="url(#hHouse)" stroke="none"/>';}
 return s;}
function doorSize(o){const d=o.door||(IT[o.type]||{}).door;if(!d)return '';const f=v=>{const i=Math.round(v*12);return i%12?Math.floor(i/12)+"'"+(i%12)+'"':String(i/12)};return f(d[0])+'x'+f(d[1])}
function symLabel(o){const w=o.w,h=Math.min(o.h,pxf()),t=o.type;let lx=0,ly=0,txt0='',fs=12,fill='#111';
 if(t==='ohdoor'||t==='partydoor'){ly=-h/2-16;txt0=doorSize(o)+' '+(o.label||IT[t].lab);fs=t==='ohdoor'?13:12}
 else if(t==='servicedoor'||t==='sdhalf'||t==='sdfrench'){ly=0;lx=0;txt0=(o.dimW!=null?fmtFt(o.dimW)+' ':'')+(o.label||IT[t].lab);fs=11}
 else if(t==='meter'||t==='ac'){ly=-h/2-12;txt0=o.label||IT[t].lab;fs=11}
 else if(t==='window'){ly=-h/2-12;txt0=o.label||'WINDOW';fs=11}
 else if(t==='pole'){ly=-w/2-12;txt0=o.label||'POLE'}
 else if(t==='housecorner'){lx=-w/2+w*0.35;ly=-h/2+h*0.35;txt0=o.label||'HOUSE';fs=13}
 if(!txt0)return null;if(o.fx)lx=-lx;if(o.fy&&!['ohdoor','partydoor','window','pole','meter','ac'].includes(t))ly=-ly;const q=R.rot([o.cx+lx,o.cy+ly],[o.cx,o.cy],o.rot||0);/* keep text above the item when the symbol is flipped */
 if(t==='north')return null;if(t==='ohdoor'||t==='partydoor'||t==='window'||t==='pole'||t==='meter'||t==='ac'){const a=readable(o.rot||0);const q2=R.rot([o.cx+lx,o.cy+ly],[o.cx,o.cy],a);return{x:q2[0],y:q2[1]+fs*.35,t:txt0,fs,fill}}
 return{x:q[0],y:q[1]+fs*.35,t:txt0,fs,fill}}
function objSVG(o){const y=styleOf(o);const dash=y.dash?' stroke-dasharray="'+y.dash+'"':'';let s='';
 if(o.g==='pts'){
   if(o.type==='free'){s+='<path d="'+ptsPath(o.pts,false)+'" fill="none" stroke="'+y.st+'" stroke-width="'+y.sw+'" stroke-linecap="round" stroke-linejoin="round"/>';return s}
   s+='<path d="'+ptsPath(o.pts,o.closed)+'" fill="'+(o.closed?y.fill:'none')+'" stroke="'+y.st+'" stroke-width="'+y.sw+'"'+dash+' stroke-linejoin="miter" stroke-linecap="square"/>';
   if(o.type==='fence'){const p=o.pts,n=p.length;for(let i=0;i<(o.closed?n:n-1);i++){const a=p[i],b=p[(i+1)%n],L=R.D(a,b),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;for(let d=12;d<L-6;d+=26){const cx=a[0]+ux*d,cy=a[1]+uy*d,k=4.5;s+='<path d="M'+(cx-k)+' '+(cy-k)+'L'+(cx+k)+' '+(cy+k)+'M'+(cx+k)+' '+(cy-k)+'L'+(cx-k)+' '+(cy+k)+'" stroke="#111" stroke-width="1.5"/>'}}}
   if(o.type==='hedge'){const p=o.pts,n=p.length;for(let i=0;i<n-1;i++){const a=p[i],b=p[i+1],L=R.D(a,b),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;for(let d=8;d<L-4;d+=16){s+='<circle cx="'+(a[0]+ux*d).toFixed(1)+'" cy="'+(a[1]+uy*d).toFixed(1)+'" r="7" fill="rgba(22,101,52,.12)" stroke="#166534" stroke-width="1.4"/>'}}}
   if(o.type==='dimension'&&o.pts.length===2){const [a,b]=o.pts,L=R.D(a,b)||1,nx=-(b[1]-a[1])/L*7,ny=(b[0]-a[0])/L*7;[a,b].forEach(q=>{s+='<line x1="'+(q[0]-nx)+'" y1="'+(q[1]-ny)+'" x2="'+(q[0]+nx)+'" y2="'+(q[1]+ny)+'" stroke="#111" stroke-width="1.5"/>'})}
   if(CONC_KEYS.includes(o.type)||['house','existing','street','alley','shed','demo'].includes(o.type)){if(o.closed)s+=boxLabel(o,centroid(o));}
   else s+=lineLabels(o);
   return s;}
 if(o.g==='box'){const deg=(o.rot||0)/DEG;const trN='translate('+o.cx.toFixed(1)+' '+o.cy.toFixed(1)+') rotate('+deg.toFixed(2)+')';const tr=trN+((o.fx||o.fy)&&o.type!=='text'?' scale('+(o.fx?-1:1)+' '+(o.fy?-1:1)+')':'');
   if(o.type==='text'){const lines=String(o.text||'').split('\n');const fs=o.fs||18;s+='<g transform="'+tr+'">';lines.forEach((ln,i)=>{s+=txt(0,(i-(lines.length-1)/2)*fs*1.15+fs*0.35,ln,{fs,wt:800})});return s+'</g>'}
   if(IT[o.type]&&IT[o.type].sym){const L=symLabel(o);return '<g transform="'+tr+'">'+symSVG(o)+'</g>'+(L?txt(L.x,L.y,L.t,{fs:L.fs,fill:L.fill,rot:readable(o.rot||0)/DEG}):'');}
   s+='<g transform="'+tr+'">';
   if(o.form==='ellipse')s+='<ellipse cx="0" cy="0" rx="'+(o.w/2)+'" ry="'+(o.h/2)+'" fill="'+y.fill+'" stroke="'+y.st+'" stroke-width="'+y.sw+'"'+dash+'/>'+(o.type==='tree'?'<circle r="2.5" fill="#166534"/>':'');
   else s+='<rect x="'+(-o.w/2)+'" y="'+(-o.h/2)+'" width="'+o.w+'" height="'+o.h+'" fill="'+y.fill+'" stroke="'+y.st+'" stroke-width="'+y.sw+'"'+dash+'/>';
   if((o.type==='existing'||o.type==='demo')&&o.form==='rect')s+='<path d="M'+(-o.w/2)+' '+(-o.h/2)+'L'+(o.w/2)+' '+(o.h/2)+'M'+(o.w/2)+' '+(-o.h/2)+'L'+(-o.w/2)+' '+(o.h/2)+'" stroke="#b91c1c" stroke-width="1.4"/>';
   s+='</g>';s+=boxLabel(o,[o.cx,o.cy]);return s;}
 return s;}
function boxLabel(o,c){const typedWL=o.dimW!=null&&o.dimL!=null;const it=IT[o.type]||{};const lines=[];const name=o.label!=null&&o.label!==''?o.label:(o.type==='garage'&&st.sheet==='siteplan'?'PROPOSED GARAGE':(it.lab||''));if(name)lines.push(name);
 if(o.g==='box'&&o.form==='rect'&&o.type!=='text'&&typedWL){lines.push(fmtFt(o.dimW)+' x '+fmtFt(o.dimL));}
 if(o.g==='box'&&o.form==='ellipse'&&(o.type==='tree'||o.type==='bush'||o.type==='circle')){const d=objDims(o);if(o.dimW!=null)lines.push(Math.abs(d.w-d.h)<0.05?'⌀ '+fmtFt(d.w):fmtFt(d.w)+' x '+fmtFt(d.h));}
 if(CONC_KEYS.includes(o.type)){const a=objArea(o);if(a)lines.push(Math.round(a.sf)+' SF');}
 if(!lines.length)return '';let fs=o.type==='garage'?16:14;let s='';const bh=o.g==='box'?o.h:R.bbox(o.pts).h,bw=o.g==='box'?o.w:R.bbox(o.pts).w;if(lines.length>1&&bh<lines.length*fs*1.2+4){const one=lines.join('  ');fs=Math.min(fs,Math.max(9,bh-4));return txt(c[0],c[1]+fs*.35,one,{fs,fit:textW(one,fs,800)>bw+40?bw+40:0});}lines.forEach((ln,i)=>{s+=txt(c[0],c[1]+(i-(lines.length-1)/2)*fs*1.2+fs*.35,ln,{fs})});return s;}
function concreteBoxSVG(){if(!st.showConcrete||st.sheet!=='concrete')return '';const rows=concreteRows();if(!rows.length)return '';const d=SH().draw;const fs=13,lh=18,x=d.x+8,w=d.w-16;const h=26+rows.length*lh+24;const y=d.y+d.h-h-8;
 let s='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#111" stroke-width="1.5"/>';s+=txt(x+8,y+18,'CONCRETE',{fs:13,anchor:'start',wt:900,halo:false});
 let tot=0,miss=false;rows.forEach((r,i)=>{const yy=y+26+(i+1)*lh-4;const dims=r.dims&&r.o.form==='rect'?' '+fmtFt(r.dims.w)+'x'+fmtFt(r.dims.h):'';
   const right=Math.round(r.sf)+' SF'+(r.thk?' @ '+r.thk.v+'" = '+r2(r.cy).toFixed(2)+' CY':' — thickness?');if(r.cy!=null)tot+=r.cy;else miss=true;
   s+=txt(x+8,yy,String(r.name).slice(0,18)+dims,{fs,anchor:'start',halo:false,wt:700});s+=txt(x+w-8,yy,right,{fs,anchor:'end',halo:false,wt:800,fill:r.thk?'#111':'#b91c1c'});});
 s+='<line x1="'+x+'" y1="'+(y+h-22)+'" x2="'+(x+w)+'" y2="'+(y+h-22)+'" stroke="#111"/>';
 s+=txt(x+w-8,y+h-6,'TOTAL '+r2(tot).toFixed(2)+' CY'+(miss?' + items missing thickness':''),{fs,anchor:'end',halo:false,wt:900,fill:miss?'#b91c1c':'#111'});return s;}
function gridSVG(){if(!st.grid)return '';const d=SH().draw,p=pxf();let s='<g pointer-events="none">';for(let i=0,x=d.x;x<=d.x+d.w+.1;i++,x=d.x+i*p){s+='<line x1="'+x+'" y1="'+d.y+'" x2="'+x+'" y2="'+(d.y+d.h)+'" stroke="'+(i%5?'#e0e7ef':'#b8c7d9')+'" stroke-width="'+(i%5?.6:1)+'"/>'}
 for(let i=0,y=d.y;y<=d.y+d.h+.1;i++,y=d.y+i*p){s+='<line x1="'+d.x+'" y1="'+y+'" x2="'+(d.x+d.w)+'" y2="'+y+'" stroke="'+(i%5?'#e0e7ef':'#b8c7d9')+'" stroke-width="'+(i%5?.6:1)+'"/>'}return s+'</g>';}
const COARSE=()=>!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
function handleR(){return(COARSE()?12:8)/st.scale}
/* touch area: at least 44px across on a phone */
function handleHitR(){return(COARSE()?24:13)/st.scale}
function isCircle(o){return o.g==='box'&&o.form==='ellipse'&&Math.abs(o.w-o.h)<1}
function handlesFor(o){const r=handleR();const H=[];if(!o)return H;
 if(o.g==='box'){const L=(x,y)=>R.rot([o.cx+x,o.cy+y],[o.cx,o.cy],o.rot||0);
   if(isCircle(o)){const q=L(o.w/2,0);H.push({k:'radius',x:q[0],y:q[1]})}
   else if(o.form==='symbol'){[[1,o.w/2,0],[3,-o.w/2,0]].forEach(([i,x,y])=>{const q=L(x,y);H.push({k:'side',i,x:q[0],y:q[1]})})}
   else{boxCorners(o).forEach((c,i)=>H.push({k:'corner',i,x:c[0],y:c[1]}));if(o.type!=='text')[[0,0,-o.h/2],[1,o.w/2,0],[2,0,o.h/2],[3,-o.w/2,0]].forEach(([i,x,y])=>{const q=L(x,y);H.push({k:'side',i,x:q[0],y:q[1]})})}
   if(o.type!=='text'){const top=R.rot([o.cx,o.cy-o.h/2-34/st.scale],[o.cx,o.cy],o.rot||0);H.push({k:'rotate',x:top[0],y:top[1]});}}
 else if(o.g==='pts'&&o.type!=='free')o.pts.forEach((q,i)=>H.push({k:'vertex',i,x:q[0],y:q[1]}));return H;}
function selSVG(){const o=selObj();if(!o)return '';const r=handleR();let s='<g pointer-events="none">';
 if(o.g==='box'){const c=boxCorners(o);s+='<path d="'+ptsPath(c,true)+'" fill="none" stroke="#2563eb" stroke-width="'+(1.6/st.scale)+'" stroke-dasharray="'+(6/st.scale)+' '+(4/st.scale)+'"/>';}
 else{const b=R.bbox(o.pts);const pad=6/st.scale;s+='<rect x="'+(b.x0-pad)+'" y="'+(b.y0-pad)+'" width="'+(b.w+2*pad)+'" height="'+(b.h+2*pad)+'" fill="none" stroke="#2563eb" stroke-width="'+(1.4/st.scale)+'" stroke-dasharray="'+(6/st.scale)+' '+(4/st.scale)+'"/>';}
 handlesFor(o).forEach(h=>{if(h.k==='rotate'){s+='<line x1="'+o.cx+'" y1="'+o.cy+'" x2="'+h.x+'" y2="'+h.y+'" stroke="#2563eb" stroke-width="'+(1/st.scale)+'" opacity=".5"/><circle cx="'+h.x+'" cy="'+h.y+'" r="'+r+'" fill="#16a34a" stroke="#fff" stroke-width="'+(2/st.scale)+'"/>';}
   else s+=h.k==='side'?'<rect x="'+(h.x-r*.8)+'" y="'+(h.y-r*.8)+'" width="'+(r*1.6)+'" height="'+(r*1.6)+'" rx="'+(r*.35)+'" fill="#fff" stroke="#2563eb" stroke-width="'+(3/st.scale)+'"/>':'<circle cx="'+h.x+'" cy="'+h.y+'" r="'+r+'" fill="'+(h.k==='radius'?'#f59e0b':'#2563eb')+'" stroke="#fff" stroke-width="'+(2/st.scale)+'"/>';});
 return s+'</g>';}
/* 2026-12-22 (owner): paperwork never says "Salesman"/"Salesperson". Title blocks say "Sales Consultant" (same capitals as the old label), or "Owner" when Sam (incl. old "Samer") is the salesperson. */
function salesLabelIsSam(v){return /^\s*sam(er)?(\s+b(arakat)?\.?)?\s*$/i.test(String(v||''));}
function salesTitleLabel(upper){const sam=salesLabelIsSam(st.fields.salesman);return upper?(sam?'OWNER':'SALES CONSULTANT'):(sam?'Owner':'Sales Consultant');}
function salesLabelSVG(){const sh=SH();let s='';
 if(st.sheet==='obstruction'){
  /* printed "Salesman" sits at x 531-617, baseline ~222, underline y 224 */
  s+='<rect x="527" y="204" width="107" height="19.8" fill="#fff"/>';
  const lab=salesTitleLabel(false), sam=salesLabelIsSam(st.fields.salesman);
  s+=txt(531,222,lab,{fs:sam?17:10.5,wt:700,anchor:'start',halo:false,fill:'#000'});
 }else if(st.sheet==='concrete'){
  /* printed "SALESPERSON" sits at x 30-187, y 1393-1416, underline y 1419 */
  s+='<rect x="27" y="1390" width="164" height="28.5" fill="#fff"/>';
  const lab=salesTitleLabel(true), sam=salesLabelIsSam(st.fields.salesman);
  s+='<text x="31" y="1416" font-family="'+FONT+'" font-size="27" font-weight="400" text-anchor="start" fill="#000" textLength="'+(sam?62:228)+'" lengthAdjust="spacingAndGlyphs">'+lab+'</text>';
 }
 return s;}
function sheetMarkup(forExport){let s=defs()+chromeSVG();s+=salesLabelSVG();s+=fieldsSVG();s+='<g clip-path="url(#drawClip)">'+S().objects.map(objSVG).join('')+'</g>'+concreteBoxSVG();return s;}
function selObj(){return st.sel?S().objects.find(o=>o.id===st.sel)||null:null}
let _rq=0;function renderAll(){if(_rq)return;_rq=requestAnimationFrame(()=>{_rq=0;renderNow()})}
function renderNow(){const sh=SH();const svg=$('svg');svg.setAttribute('viewBox','0 0 '+sh.w+' '+sh.h);svg.setAttribute('width',sh.w);svg.setAttribute('height',sh.h);
 svg.innerHTML=sheetMarkup(false)+(st.tool==='select'||st.sel?selSVG():'')+'<path id="live" fill="none" stroke="#2563eb" stroke-width="'+(2.5/st.scale)+'" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>'+
  (st.preview?'<g opacity=".55">'+st.preview+'</g>':'');
 renderConcreteSummary();renderProps();updateButtons();}

/* ---------- view (pan / zoom) ---------- */
const vp=$('viewport'),paper=$('paper');
function applyView(){paper.style.transform='translate('+st.tx+'px,'+st.ty+'px) scale('+st.scale+')';}
function fitWhole(){st.view='whole';const sh=SH(),w=vp.clientWidth,h=vp.clientHeight;const s=Math.min((w-16)/sh.w,(h-16)/sh.h);st.scale=s;st.tx=(w-sh.w*s)/2;st.ty=(h-sh.h*s)/2;applyView();renderAll()}
function fitArea(){st.view='area';const d=SH().draw,w=vp.clientWidth,h=vp.clientHeight;const s=Math.min((w-20)/d.w,(h-20)/d.h);st.scale=s;st.tx=(w-d.w*s)/2-d.x*s;st.ty=(h-d.h*s)/2-d.y*s;applyView();renderAll()}
function zoomAt(f,cx,cy){const ns=Math.max(.15,Math.min(6,st.scale*f));const px=(cx-st.tx)/st.scale,py=(cy-st.ty)/st.scale;st.scale=ns;st.tx=cx-px*ns;st.ty=cy-py*ns;applyView();renderAll()}
function toSheet(e){const r=vp.getBoundingClientRect();return[(e.clientX-r.left-st.tx)/st.scale,(e.clientY-r.top-st.ty)/st.scale]}

/* ---------- history ---------- */
function snap(){const s=S();s.history.push(JSON.stringify(s.objects));if(s.history.length>80)s.history.shift();s.future=[];}
function undo(){const s=S();if(!s.history.length)return;s.future.push(JSON.stringify(s.objects));s.objects=JSON.parse(s.history.pop());st.sel=null;changed()}
function redo(){const s=S();if(!s.future.length)return;s.history.push(JSON.stringify(s.objects));s.objects=JSON.parse(s.future.pop());st.sel=null;changed()}
function changed(){persist();renderAll();renderProps(true)}

/* ---------- hints ---------- */
let _ht=0;function hint(t,ms){const h=$('hint');h.textContent=t;h.style.display=t?'block':'none';clearTimeout(_ht);if(t&&ms!==0)_ht=setTimeout(()=>{h.style.display='none'},ms||2600)}
function toolHint(){const it=IT[st.item];if(st.tool==='select')return hint('Tap an item to change it. Drag to move, dots to resize or turn.',3000);if(st.tool==='erase')return hint('Tap or rub over items to erase them.',2500);if(st.tool==='pan')return hint('Drag to move the view, pinch to zoom.',2200);
 if(!it)return;if(it.sym)return hint('Tap to place a '+it.n.toLowerCase()+', or draw along a wall to set its width.',3200);if(it.k==='text')return hint('Tap where the text goes.',2500);
 if(it.stamp==='box')return hint('Draw the '+it.n.toLowerCase()+' — or tap an empty spot to type its size.',3200);hint('Draw a '+it.n.toLowerCase()+'.',2000);}

/* ---------- creating objects ---------- */
function newObj(type,geo){return Object.assign({id:uid(),type,label:''},geo)}
function addObj(o){snap();S().objects.push(o);if(st.tool==='draw'){st.tool='select';st.sel=null;setMore&&setMore(false);updateButtons();hint('Done. Tap it to edit, or pick another item.',1800)}changed();return o}
function placeBox(type,cx,cy,wFt,hFt,form){const p=pxf();const o=newObj(type,{g:'box',form:form||'rect',cx,cy,w:wFt*p,h:hFt*p,rot:0,dimW:wFt,dimL:hFt});
 const d=SH().draw;o.cx=Math.max(d.x+o.w/2,Math.min(d.x+d.w-o.w/2,o.cx));o.cy=Math.max(d.y+o.h/2,Math.min(d.y+d.h-o.h/2,o.cy));if(o.w>d.w)o.cx=d.x+d.w/2;if(o.h>d.h)o.cy=d.y+d.h/2;
 if(st.snap&&form!=='ellipse'){const {A,Sg}=anchorsAndSegs(null);const r=R.snapBox(o,A,16/st.scale,Sg);Object.assign(o,r.box,{w:o.w,h:o.h,cx:r.joins?r.box.cx:o.cx,cy:r.joins?r.box.cy:o.cy});}
 return addObj(o);}
function nearestWall(p,tol){const {Sg}=anchorsAndSegs(null);let best=null,bd=tol;Sg.forEach(sg=>{const r=R.segDist(p,sg[0],sg[1]);if(r.d<bd){bd=r.d;best={pt:r.pt,a:Math.atan2(sg[1][1]-sg[0][1],sg[1][0]-sg[0][0]),c:sg.c||null}}});return best}
function readable(a){a=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI);if(a>Math.PI/2+1e-6&&a<=3*Math.PI/2+1e-6)a-=Math.PI;if(a>Math.PI)a-=2*Math.PI;return a}
function placeSym(type,c,widthPx,rotA){const it=IT[type],p=pxf();let w=widthPx||it.def[0]*p;if(type==='north'){return addObj(newObj(type,{g:'box',form:'symbol',cx:c[0],cy:c[1],w:54,h:78,rot:0}))}const swing=type==='servicedoor'||type==='sdhalf'||type==='sdfrench';if((type==='ohdoor'||type==='partydoor')){w=it.door[0]*p;}
 let h=swing?(type==='sdfrench'?w/2:w):(type==='pole'?w:(type==='housecorner'?(widthPx?w:it.def[1]*p):it.def[1]*p));
 let rot=rotA||0,inward=null;const wall=['pole','housecorner','meter','ac'].includes(type)?null:nearestWall(c,Math.max(24/st.scale,h));
 if(wall){c=wall.pt;rot=wall.a;inward=wall.c;}
 rot=readable(rot);if(Math.abs(Math.sin(rot))<.12)rot=0;else if(Math.abs(Math.cos(rot))<.12)rot=Math.PI/2;
 let cx=c[0],cy=c[1];
 if(swing){let off=R.rot([0,-h/2],[0,0],rot);if(inward&&(off[0]*(inward[0]-cx)+off[1]*(inward[1]-cy))<0){rot+=Math.PI;off=[-off[0],-off[1]]}cx+=off[0];cy+=off[1];}
 const extra=it.door?{door:it.door.slice()}:{};return addObj(newObj(type,Object.assign({g:'box',form:'symbol',cx,cy,w,h,rot},extra)));}
async function tapPlace(p){const it=IT[st.item];
 if(it.k==='text'){const v=await ask('Text on the sheet',[{id:'t',label:'Text',value:'',type:'textarea',ph:'e.g. Concrete 4in, Alley, Gas meter'}]);if(!v||!v.t.trim())return;const fs=18;const lines=v.t.trim().split('\n');const w=Math.max(...lines.map(l=>textW(l,fs,800)))+8;addObj(newObj('text',{g:'box',form:'text',cx:p[0],cy:p[1],w,h:lines.length*fs*1.15+6,rot:0,text:v.t.trim(),fs}));return;}
 if(it.sym){placeSym(it.k,p);return;}
 if(it.stamp==='box'){let def=it.def;if(it.k==='garage'){const w=parseFt(st.fields.cSizeW),l=parseFt(st.fields.cSizeL);if(w>0&&l>0)def=[w,l];}
   if(it.k==='existing'&&st.sheet==='obstruction'){const w=parseFt(st.fields.oSizeW),l=parseFt(st.fields.oSizeL);if(w>0&&l>0)def=[w,l];}
   const v=await ask(it.n+' size',[{id:'s',label:'Width x Length (feet)',value:fmtFt(def[0])+' x '+fmtFt(def[1]),ph:"20 x 22"}]);if(!v)return;const d=parseWxL(v.s);if(!d){hint('Type the size like 20 x 22');return;}placeBox(it.k,p[0],p[1],d[0],d[1]);return;}
 if(it.stamp==='circle'){const P=pxf(),r=it.def[0]*P;addObj(newObj(it.k,{g:'box',form:'ellipse',cx:p[0],cy:p[1],w:r,h:r,rot:0}));return;}
 if(it.stamp==='line'){const L=it.def[0]*pxf();addObj(newObj(it.k,{g:'pts',pts:[[p[0]-L/2,p[1]],[p[0]+L/2,p[1]]],closed:false}));return;}
 hint('Draw it with your finger, pencil or mouse.');}
function finishStroke(pts){const it=IT[st.item]||IT.line,unit=1/st.scale;
 if(it.sym||it.k==='text'){const L=R.pathLen(pts);if(L<10*unit||it.k==='text'){const h=hitTest(pts[0],10*unit);if(h&&it.k!=='text'&&!it.sym){st.tool='select';updateButtons();return selectObj(h)}return tapPlace(pts[0]);}
   const a=pts[0],b=pts[pts.length-1];placeSym(it.k,[(a[0]+b[0])/2,(a[1]+b[1])/2],R.D(a,b),Math.atan2(b[1]-a[1],b[0]-a[0]));return;}
 const rec=R.recognize(pts,{unit,want:it.want||'auto'});
 if(rec.g==='tap'){const h=hitTest(rec.at||pts[0],12*unit);if(h){st.tool='select';updateButtons();return selectObj(h);}if(it.stamp)return tapPlace(rec.at||pts[0]);hint('That was a tap. Draw a longer stroke, or use Select to pick an item.');return;}
 /* a tiny scribble is not an item: ignore it and keep the tool ready */
 {const bb=R.bbox(pts);if(Math.max(bb.w,bb.h)*st.scale<14){hint('Too small to draw. Drag a longer stroke.',1800);return;}}
 let o;
 if(rec.g==='box'){o=newObj(it.k,{g:'box',form:rec.form,cx:rec.cx,cy:rec.cy,w:rec.w,h:rec.h,rot:rec.rot||0});
   if(st.snap){const {A,Sg}=anchorsAndSegs(null);const r=R.snapBox(o,A,18*unit,Sg);o=Object.assign(o,r.box);if(r.joins)hint('Snapped flush',1200);}}
 else{o=newObj(it.k,{g:'pts',pts:rec.pts,closed:!!rec.closed});if(rec.shape==='curve')o.curve=1;
   if(st.snap&&it.k!=='free'){const {A,Sg}=anchorsAndSegs(null);const r=R.snapPts({pts:o.pts,closed:o.closed},A,(it.k==='dimension'||o.curve)?[]:Sg,(it.k==='dimension'?10:18)*unit);o.pts=r.shape.pts;if(r.joins||r.flush)hint(r.flush?'Snapped flush to the line':'Snapped to the corner',1200);}}
 addObj(o);
 if(it.k==='dimension')hint('Tap the dimension to type its length.',2200);
 else if(it.k==='garage'||CONC_KEYS.includes(it.k))hint('Drawn. Tap it to type its size.',2400);
}

/* ---------- selection editing ---------- */
function selectObj(o){st.sel=o?o.id:null;renderAll();renderProps(true)}
function deleteSel(){const o=selObj();if(!o)return;snap();S().objects=S().objects.filter(x=>x.id!==o.id);st.sel=null;changed()}
function flipSel(axis){const o=selObj();if(!o||o.type==='text')return;snap();
 if(o.g==='box'){const swing=['servicedoor','sdhalf','sdfrench'].includes(o.type);
   if(axis==='h')o.fx=!o.fx;else{ if(swing){const s0=o.fy?-1:1;const d=R.rot([0,s0*o.h],[0,0],o.rot||0);o.cx+=d[0];o.cy+=d[1];} o.fy=!o.fy;}
   if(!o.fx)delete o.fx;if(!o.fy)delete o.fy;}
 else{const c=centroid(o),a=o.rot||0;o.pts=o.pts.map(q=>{const l=R.rot(q,c,-a);const m=axis==='h'?[2*c[0]-l[0],l[1]]:[l[0],2*c[1]-l[1]];return R.rot(m,c,a)})}
 changed();hint(axis==='h'?'Flipped left-right':'Flipped top-bottom',1200)}
function dupSel(){const o=selObj();if(!o)return;const c=JSON.parse(JSON.stringify(o));c.id=uid();const d=24/st.scale;if(c.g==='box'){c.cx+=d;c.cy+=d}else c.pts=c.pts.map(q=>[q[0]+d,q[1]+d]);addObj(c);selectObj(c)}
function rotateSel(deg){const o=selObj();if(!o)return;snap();const a=deg*DEG;if(o.g==='box')o.rot=((o.rot||0)+a);else{const c=centroid(o);o.pts=o.pts.map(q=>R.rot(q,c,a))}changed()}
function typesFor(o){if(o.type==='text')return['text'];if(o.g==='box'&&o.form==='symbol')return ITEMS.filter(i=>i.sym).map(i=>i.k);
 const x=k=>SH().letter?k:k.filter(t=>!(IT[t]&&IT[t].only));
 if(o.g==='box')return x(['garage','apron','driveway','approach','sidewalk','slab','patio','house','shed','existing','demo','street','alley','tree','bush','circle','line']);
 if(o.closed)return x(['garage','apron','driveway','approach','sidewalk','slab','patio','house','shed','existing','demo','street','alley','propline','fence','easement','line']);
 return x(['propline','fence','gate','hedge','easement','line','dimension','free']);}
let _propsKey='';
function renderProps(force){const box=$('props');const o=selObj();if(!o){box.classList.remove('show');box.innerHTML='';_propsKey='';return}
 const key=o.id+'|'+st.sheet;if(!force&&key===_propsKey){updateReadouts();return}_propsKey=key;
 const it=IT[o.type]||{};let h='<h4><span>'+E(it.n||'Item')+'</span><button type="button" id="pDone" style="min-height:36px">Done</button></h4>';
 if(o.type!=='text'){h+='<div class="field"><label>This is a</label><select id="pType">'+typesFor(o).map(k=>'<option value="'+k+'"'+(k===o.type?' selected':'')+'>'+E(IT[k].n)+'</option>').join('')+'</select></div>';
   h+='<div class="field"><label>Label on the sheet</label><input id="pLabel" value="'+E(o.label||'')+'" placeholder="'+E(it.lab||'(none)')+'"></div>';}
 else h+='<div class="field"><label>Text</label><textarea id="pText">'+E(o.text||'')+'</textarea></div><div class="field"><label>Text size</label><select id="pFs">'+[12,14,18,22,28,36].map(v=>'<option'+(v===(o.fs||18)?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
 if(o.g==='box'&&o.type!=='text'){const d=objDims(o);
   if(o.form==='symbol'&&(o.type==='ohdoor'||o.type==='partydoor'))h+='<div class="field"><label>Door size (width x height)</label><input id="pDoor" value="'+E(doorSize(o))+'" placeholder="'+(o.type==='ohdoor'?'16x7':'6x7')+'"></div>';
   else if(o.form==='symbol')h+='<div class="field"><label>Width (label only)</label><input id="pW" inputmode="decimal" value="'+(o.dimW!=null?fmtFt(o.dimW):'')+'" placeholder="type feet"></div>';
   else if(o.form==='ellipse'&&Math.abs(o.w-o.h)<1)h+='<div class="field"><label>Diameter</label><input id="pW" inputmode="decimal" value="'+(o.dimW!=null?fmtFt(o.dimW):'')+'" placeholder="type feet"></div>';
   else h+='<div class="row2"><div class="field"><label>Width</label><input id="pW" inputmode="decimal" value="'+(o.dimW!=null?fmtFt(o.dimW):'')+'" placeholder="type feet"></div><div class="field"><label>Length</label><input id="pL" inputmode="decimal" value="'+(o.dimL!=null?fmtFt(o.dimL):'')+'" placeholder="type feet"></div></div>';
   if(o.form!=='symbol')h+='<div class="muted" style="margin:-2px 0 6px">Type feet and inches like 22 or 22\'6. Blank = no size on the sheet. A typed size prints and sets the math; it never changes how the shape is drawn. Drag the handles to resize.</div>';}
 if(o.g==='pts'&&o.type!=='free'&&!o.curve){const n=o.pts.length,segs=o.closed?n:n-1;h+='<div class="field"><label>'+(segs>1?'Side lengths':'Length')+'</label><div class="row2">';
   for(let i=0;i<segs;i++){const typed=o.segDims&&o.segDims[i]!=null;h+='<input data-seg="'+i+'" inputmode="decimal" value="'+(typed?fmtFt(o.segDims[i]):'')+'" placeholder="'+(segs>1?'Side '+(i+1):'type feet')+'">';}
   h+='</div><div class="muted" style="margin-top:4px">Blank = no length on the sheet. A typed length prints.</div></div>';
   if(o.closed&&CONC_KEYS.includes(o.type))h+='<div class="field"><label>Square feet (optional — or type all 4 sides)</label><input id="pSF" inputmode="decimal" value="'+(o.sfTyped>0?o.sfTyped:'')+'" placeholder="type sq ft"></div>';}
 if(CONC_KEYS.includes(o.type)){const t=defaultThk(o);h+='<div class="field"><label>Concrete thickness (inches)</label><input id="pThk" inputmode="decimal" value="'+(o.thk!=null?o.thk:'')+'" placeholder="'+(t?t.v+'" — '+t.src:'Enter thickness')+'"></div><div id="pConc" class="muted"></div>';}
 h+='<div class="btns big"><button type="button" id="pRot90L" aria-label="Rotate left 90">⟲ 90°</button><button type="button" id="pRot90" aria-label="Rotate right 90">⟳ 90°</button>'+(o.type!=='text'?'<button type="button" id="pFlipH" aria-label="Flip left-right">⇆ Flip</button><button type="button" id="pFlipV" aria-label="Flip top-bottom">⇅ Flip</button>':'')+'</div><div class="btns"><button type="button" id="pRotL">⟲ 15°</button><button type="button" id="pRotR">⟳ 15°</button></div>';
 h+='<div class="btns"><button type="button" id="pDup">Duplicate</button><button type="button" class="danger" id="pDel">Delete</button></div>';
 box.innerHTML=h;box.classList.add('show');
 const on=(id,ev,fn)=>{const el=$(id);if(el)el.addEventListener(ev,fn)};
 on('pDone','click',()=>selectObj(null));on('pDel','click',deleteSel);on('pDup','click',dupSel);on('pRotL','click',()=>rotateSel(-15));on('pRotR','click',()=>rotateSel(15));on('pRot90','click',()=>rotateSel(90));on('pRot90L','click',()=>rotateSel(-90));on('pFlipH','click',()=>flipSel('h'));on('pFlipV','click',()=>flipSel('v'));
 on('pType','change',e=>{snap();o.type=e.target.value;if((o.type==='tree'||o.type==='bush')&&o.g==='box'){const r=(o.w+o.h)/2;o.w=o.h=r}changed();});
 on('pLabel','input',e=>{o.label=e.target.value;persist();renderAll()});on('pLabel','focus',()=>snap());
 on('pText','input',e=>{o.text=e.target.value;const lines=o.text.split('\n');const fs=o.fs||18;o.w=Math.max(...lines.map(l=>textW(l,fs,800)))+8;o.h=lines.length*fs*1.15+6;persist();renderAll()});on('pText','focus',()=>snap());
 on('pFs','change',e=>{snap();o.fs=+e.target.value;const lines=String(o.text||'').split('\n');o.w=Math.max(...lines.map(l=>textW(l,o.fs,800)))+8;o.h=lines.length*o.fs*1.15+6;changed()});
 const applyWL=()=>{const wv=$('pW')?parseFt($('pW').value):null,lv=$('pL')?parseFt($('pL').value):null;snap();const p=pxf();
   if(o.form==='symbol'){o.dimW=wv>0?wv:null;changed();return;}
   if(o.form==='ellipse'&&!$('pL')){if(wv>0){o.dimW=o.dimL=wv}else{o.dimW=o.dimL=null}changed();return;}
   o.dimW=wv>0?wv:null;o.dimL=lv>0?lv:null; /* typed sizes only set the label and the math; the drawing keeps its size */
   if(o.type==='garage'&&st.sheet==='concrete'&&o.dimW&&o.dimL&&!st.fields.cSizeW&&!st.fields.cSizeL){st.fields.cSizeW=String(o.dimW);st.fields.cSizeL=String(o.dimL);buildFieldForms();}
   if(o.type==='apron'&&st.sheet==='concrete'&&o.dimW&&o.dimL&&!st.fields.cApronW&&!st.fields.cApronL){st.fields.cApronW=String(o.dimW);st.fields.cApronL=String(o.dimL);buildFieldForms();}
   changed();};
 on('pW','change',applyWL);on('pL','change',applyWL);
 box.querySelectorAll('[data-seg]').forEach(inp=>inp.addEventListener('change',()=>{snap();const i=+inp.dataset.seg;o.segDims=o.segDims||[];const v=parseFt(inp.value);o.segDims[i]=v>0?v:null;changed()}));
 on('pSF','change',e=>{snap();const v=parseFloat(e.target.value);o.sfTyped=v>0?v:null;changed()});
 on('pDoor','change',e=>{const m=String(e.target.value||'').toLowerCase().replace(/×/g,'x').split('x');const a=parseFt(m[0]),b=m.length>1?parseFt(m[1]):null;if(!(a>0)){hint('Type the door like 16x7');return}snap();o.door=[a,b>0?b:(o.door||IT[o.type].door)[1]];changed();renderProps(true)});
 on('pThk','change',e=>{snap();const v=parseFloat(e.target.value);o.thk=v>0?v:null;changed()});
 updateReadouts();}
function updateReadouts(){const o=selObj();const el=$('pConc');if(!o||!el)return;const r=concreteRows().find(x=>x.o.id===o.id);if(!r){el.textContent='Type the size above to get square feet and yards.';return}
 el.innerHTML=Math.round(r.sf)+' SF'+''+(r.thk?' × '+r.thk.v+'" = <b>'+r2(r.cy).toFixed(2)+' CY</b>':' — <span class="need">enter a thickness to get yards</span>');}

/* ---------- concrete summary panel ---------- */
function renderConcreteSummary(){const el=$('concreteSum');if(!el)return;const rows=concreteRows();if(!rows.length){el.innerHTML='Tap a garage, apron, driveway, approach, sidewalk or slab and type its size to see square feet and yards.';return}
 let tot=0,sf=0,miss=0;let h='<table class="ctable"><tr><th>Item</th><th class="n">SF</th><th class="n">Thick</th><th class="n">CY</th></tr>';
 rows.forEach(r=>{sf+=r.sf;if(r.cy!=null)tot+=r.cy;else miss++;h+='<tr><td>'+E(r.name)+(r.dims&&r.o.form==='rect'?'<br><small>'+fmtFt(r.dims.w)+' x '+fmtFt(r.dims.h)+(r.typed?'':' (scaled)')+'</small>':'')+'</td><td class="n">'+Math.round(r.sf)+'</td><td class="n">'+(r.thk?r.thk.v+'"':'<button type="button" data-fix="'+r.o.id+'" style="min-height:30px;padding:2px 6px" class="need">Enter</button>')+'</td><td class="n">'+(r.cy!=null?r2(r.cy).toFixed(2):'—')+'</td></tr>'});
 h+='<tr><th>Total</th><th class="n">'+Math.round(sf)+'</th><th></th><th class="n">'+r2(tot).toFixed(2)+'</th></tr></table>';
 if(miss)h+='<div class="need" style="margin-top:4px">'+miss+' item'+(miss>1?'s need':' needs')+' a thickness — total yards are not complete.</div>';
 const srcs=[...new Set(rows.filter(r=>r.thk&&r.o.thk==null).map(r=>r.thk.src))];if(srcs.length)h+='<div class="muted" style="margin-top:4px">Default thickness from: '+E(srcs.join('; '))+'. Tap an item to change it.</div>';
 h+='<div class="muted" style="margin-top:4px">Yards = SF × inches ÷ 12 ÷ 27, no waste added.</div>';
 el.innerHTML=h;el.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{const o=S().objects.find(x=>x.id===b.dataset.fix);closeSide();setTool('select');selectObj(o);setTimeout(()=>{const t=$('pThk');if(t)t.focus()},50)});}

/* ---------- pointer input: finger, Apple Pencil, mouse, trackpad ---------- */
const P=new Map();let gest=null;let penSeen=false;
function vpXY(e){const r=vp.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
vp.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.props,.morepanel'))return;e.preventDefault();try{vp.setPointerCapture(e.pointerId)}catch(_){}
 if(e.pointerType==='pen')penSeen=true;P.set(e.pointerId,{xy:vpXY(e),type:e.pointerType});
 if(P.size===2){ /* second finger: pinch / two-finger pan, drop the stroke in progress */
   if(gest&&gest.k==='stroke'){$('live')&&$('live').setAttribute('d','')}
   if(gest&&gest.k==='drag'&&gest.pre){const s=S();s.objects=JSON.parse(gest.pre);}
   const [a,b]=[...P.values()].map(v=>v.xy);gest={k:'pinch',d0:Math.hypot(a[0]-b[0],a[1]-b[1])||1,s0:st.scale,m0:[(a[0]+b[0])/2,(a[1]+b[1])/2],tx0:st.tx,ty0:st.ty};renderAll();return;}
 if(P.size>2)return;
 const p=toSheet(e);
 const panOnly=st.tool==='pan'||e.button===1||e.button===2||(st.fingerPan&&e.pointerType==='touch');
 if(panOnly){gest={k:'pan',s:vpXY(e),tx0:st.tx,ty0:st.ty};return}
 if(st.tool==='draw'&&st.sel){const o=selObj();if(o){const h=nearestHandle(o,p);if(h){gest={k:'drag',mode:h.k,i:h.i,start:p,orig:JSON.parse(JSON.stringify(o)),pre:JSON.stringify(S().objects),moved:false};return}
   if(hitObj(o,p,6/st.scale)){gest={k:'drag',mode:'move',start:p,orig:JSON.parse(JSON.stringify(o)),pre:JSON.stringify(S().objects),moved:false,tapSel:true};return}}}
 if(st.tool==='draw'){gest={k:'stroke',pts:[p],t0:performance.now()};return}
 if(st.tool==='erase'){gest={k:'erase',pre:JSON.stringify(S().objects),hit:false};eraseAt(p);return}
 if(st.tool==='select'){const o=selObj();if(o){const h=nearestHandle(o,p);if(h){gest={k:'drag',mode:h.k,i:h.i,start:p,orig:JSON.parse(JSON.stringify(o)),pre:JSON.stringify(S().objects),moved:false};return}}
   const hit=hitTest(p,10/st.scale);if(hit){if(st.sel!==hit.id)selectObj(hit);gest={k:'drag',mode:'move',start:p,orig:JSON.parse(JSON.stringify(hit)),pre:JSON.stringify(S().objects),moved:false};return}
   if(st.sel)selectObj(null);gest={k:'pan',s:vpXY(e),tx0:st.tx,ty0:st.ty,tapInfo:p};}
},{passive:false});
vp.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;e.preventDefault();P.get(e.pointerId).xy=vpXY(e);if(!gest)return;
 if(gest.k==='pinch'){if(P.size<2)return;const [a,b]=[...P.values()].map(v=>v.xy);const d=Math.hypot(a[0]-b[0],a[1]-b[1]);const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   const ns=Math.max(.15,Math.min(6,gest.s0*d/gest.d0));const px=(gest.m0[0]-gest.tx0)/gest.s0,py=(gest.m0[1]-gest.ty0)/gest.s0;st.scale=ns;st.tx=m[0]-px*ns;st.ty=m[1]-py*ns;applyView();return}
 if(gest.k==='pan'){const q=vpXY(e);st.tx=gest.tx0+q[0]-gest.s[0];st.ty=gest.ty0+q[1]-gest.s[1];applyView();return}
 if(gest.k==='stroke'){const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];(evs.length?evs:[e]).forEach(ev=>gest.pts.push(toSheet(ev)));const l=$('live');if(l)l.setAttribute('d','M'+gest.pts.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L'));return}
 if(gest.k==='erase'){eraseAt(toSheet(e));return}
 if(gest.k==='drag')dragTo(toSheet(e));
},{passive:false});
function endPointer(e){if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!gest)return;
 if(gest.k==='pinch'){if(P.size===0){gest=null;renderAll()}return}
 const g=gest;gest=null;
 if(g.k==='pan'){renderAll();return}
 if(g.k==='stroke'){const l=$('live');if(l)l.setAttribute('d','');if(e.type==='pointercancel'&&g.pts.length<3)return;const was=st.sel;finishStroke(g.pts);if(st.sel&&st.sel!==was)keepSelVisible();return}
 if(g.k==='erase'){if(g.hit){S().history.push(g.pre);S().future=[];changed()}return}
 if(g.k==='drag'){if(g.moved){S().history.push(g.pre);S().future=[];changed()}else{renderAll();keepSelVisible()}}}
/* after tapping an item, slide the view (no zoom) so the item and its handles are not hidden under the edit panel */
function keepSelVisible(){const o=selObj(),pe=$('props');if(!o||!pe||!pe.classList.contains('show'))return;
 const vr=vp.getBoundingClientRect(),pr=pe.getBoundingClientRect();if(!pr.width)return;
 const b=o.g==='box'?R.bbox(boxCorners(o)):R.bbox(o.pts);const m=28;
 const L=vr.left+st.tx+b.x0*st.scale-m,Rr=vr.left+st.tx+(b.x0+b.w)*st.scale+m,T=vr.top+st.ty+b.y0*st.scale-m,B=vr.top+st.ty+(b.y0+b.h)*st.scale+m;
 const ix=Math.min(Rr,pr.right)-Math.max(L,pr.left),iy=Math.min(B,pr.bottom)-Math.max(T,pr.top);if(ix<=0||iy<=0)return;
 let dx=0,dy=0;
 if(pr.left>vr.left+vr.width*0.4){const free=pr.left-8;dx=Math.max(free-Rr,vr.left-L);if(dx>0)dx=0}
 else{const free=pr.top-8;dy=Math.max(free-B,vr.top-T);if(dy>0)dy=0}
 if(!dx&&!dy)return;st.tx+=dx;st.ty+=dy;applyView();renderAll()}
vp.addEventListener('pointerup',endPointer);vp.addEventListener('pointercancel',endPointer);
vp.addEventListener('wheel',e=>{e.preventDefault();const q=vpXY(e);if(e.ctrlKey||e.metaKey){zoomAt(Math.exp(-e.deltaY*0.01),q[0],q[1])}else{st.tx-=e.deltaX;st.ty-=e.deltaY;applyView()}},{passive:false});
['gesturestart','gesturechange','touchmove','touchstart','touchend'].forEach(t=>vp.addEventListener(t,e=>{if(e.target&&e.target.closest&&e.target.closest('.props,.morepanel'))return;e.preventDefault()},{passive:false}));
vp.addEventListener('contextmenu',e=>e.preventDefault());
function nearestHandle(o,p){let best=null,bd=handleHitR();handlesFor(o).forEach(h=>{const d=Math.hypot(h.x-p[0],h.y-p[1]);if(d<=bd){bd=d;best=h}});return best}
function eraseAt(p){const h=hitTest(p,10/st.scale);if(h){S().objects=S().objects.filter(o=>o.id!==h.id);if(st.sel===h.id)st.sel=null;gest.hit=true;renderAll()}}
function snapPt(p,exceptId){if(!st.snap)return p;const {A,Sg}=anchorsAndSegs(exceptId);const tol=16/st.scale;let best=null,bd=tol;A.forEach(a=>{const d=R.D(a,p);if(d<bd){bd=d;best=a}});if(best)return best.slice();
 bd=tol*0.8;Sg.forEach(sg=>{const r=R.segDist(p,sg[0],sg[1]);if(r.d<bd){bd=r.d;best=r.pt}});return best?best.slice():p}
function dragTo(p){const g=gest,o=selObj();if(!o)return;const dx=p[0]-g.start[0],dy=p[1]-g.start[1];if(Math.hypot(dx,dy)*st.scale>3)g.moved=true;if(!g.moved)return;const O=g.orig;
 if(g.mode==='move'){if(o.g==='box'){o.cx=O.cx+dx;o.cy=O.cy+dy}else o.pts=O.pts.map(q=>[q[0]+dx,q[1]+dy]);
   if(st.snap&&o.g==='box'&&o.form==='rect'){const {A}=anchorsAndSegs(o.id);let best=null,bd=12/st.scale;R.boxCorners(o).forEach(c=>A.forEach(a=>{const d=R.D(a,c);if(d<bd){bd=d;best=[a[0]-c[0],a[1]-c[1]]}}));if(best){o.cx+=best[0];o.cy+=best[1]}}}
 else if(g.mode==='corner'&&o.g==='box'){if(o.type!=='text')p=snapPt(p,o.id);const oc=R.boxCorners(O)[(g.i+2)%4];const u=R.rot(p,oc,-(O.rot||0));let w=Math.abs(u[0]-oc[0]),h=Math.abs(u[1]-oc[1]);
   if(o.form==='ellipse'&&Math.abs(O.w-O.h)<1){w=h=Math.max(w,h)}if(o.form==='symbol'&&(o.type==='servicedoor'||o.type==='partydoor'||o.type==='pole')){w=h=Math.max(w,h)}if(o.type==='text'){const k=Math.max(.3,w/O.w);o.fs=Math.max(8,Math.round((O.fs||18)*k));const lines=String(o.text||'').split('\n');w=Math.max(...lines.map(l=>textW(l,o.fs,800)))+8;h=lines.length*o.fs*1.15+6}
   w=Math.max(4,w);h=Math.max(4,h);const sx=Math.sign(u[0]-oc[0])||1,sy=Math.sign(u[1]-oc[1])||1;const c=R.rot([oc[0]+sx*w/2,oc[1]+sy*h/2],oc,O.rot||0);o.w=w;o.h=h;o.cx=c[0];o.cy=c[1];}
 else if(g.mode==='side'&&o.g==='box'){const q0=snapPt(p,o.id);const a=O.rot||0;const u=R.rot(q0,[O.cx,O.cy],-a);const horiz=g.i===1||g.i===3;
   const fixed=horiz?(g.i===1?O.cx-O.w/2:O.cx+O.w/2):(g.i===2?O.cy-O.h/2:O.cy+O.h/2);const mv=horiz?u[0]:u[1];let len=Math.max(4,g.i===1||g.i===2?mv-fixed:fixed-mv);
   if(horiz){o.w=len;const ncx=g.i===1?fixed+len/2:fixed-len/2;const c=R.rot([ncx,O.cy],[O.cx,O.cy],a);o.cx=c[0];o.cy=c[1];if(o.form==='symbol'&&['servicedoor','sdhalf','pole','meter','ac'].includes(o.type))o.h=o.w;if(o.type==='sdfrench')o.h=o.w/2}
   else{o.h=len;const ncy=g.i===2?fixed+len/2:fixed-len/2;const c=R.rot([O.cx,ncy],[O.cx,O.cy],a);o.cx=c[0];o.cy=c[1]}}
 else if(g.mode==='radius'&&o.g==='box'){const r=Math.max(3,R.D(p,[O.cx,O.cy]));o.w=o.h=2*r;}
 else if(g.mode==='rotate'&&o.g==='box'){let a=Math.atan2(p[1]-O.cy,p[0]-O.cx)+Math.PI/2;const s15=Math.round(a/(15*DEG))*15*DEG;if(Math.abs(a-s15)<4*DEG)a=s15;o.rot=a}
 else if(g.mode==='vertex'&&o.g==='pts'){let q=p;if(st.snap){const {A}=anchorsAndSegs(o.id);let best=null,bd=14/st.scale;A.forEach(a=>{const d=R.D(a,q);if(d<bd){bd=d;best=a}});if(best)q=best.slice();else{const prev=O.pts[g.i-1]||(O.closed?O.pts[O.pts.length-1]:null);if(prev){if(Math.abs(q[1]-prev[1])*st.scale<8)q=[q[0],prev[1]];else if(Math.abs(q[0]-prev[0])*st.scale<8)q=[prev[0],q[1]];}}}
   o.pts=O.pts.map(x=>x.slice());o.pts[g.i]=q;}
 renderAll();}

/* ---------- tools + palette ---------- */
function setTool(t){st.tool=t;if(t!=='select'&&t!=='draw')selectObj(null);updateButtons();renderAll();toolHint()}
function setItem(k){st.item=k;st.tool='draw';selectObj(null);updateButtons();renderAll();toolHint()}
function chipHTML(i){return '<button type="button" class="chip" data-item="'+i.k+'"><svg viewBox="0 0 26 20">'+(ICON[i.k]||'')+'</svg><span>'+E(i.n)+'</span></button>'}
const QUICK=['garage','apron','driveway','servicedoor','partydoor','ohdoor'];
const QN={driveway:'Driveway',servicedoor:'Service Door',partydoor:'Party Door',ohdoor:'OH Door'};
const MORE_GROUPS=[['Doors & windows',['servicedoor','sdhalf','sdfrench','partydoor','ohdoor','window']],['Trees & plants',['tree','bush','hedge']],
 ['Concrete & paving',['garage','apron','driveway','approach','sidewalk','slab','patio']],['Buildings',['house','shed','existing','demo','housecorner']],
 ['Lines & boundaries',['propline','fence','gate','easement','street','alley','dimension','line','circle','free']],['Utilities',['pole','meter','ac']],['Labels',['text','north']]];
const SEL_ICON='<path d="M8 2 L8 17 L12 13 L15 19 L17.5 18 L14.5 12 L20 12 Z" fill="#111"/>';
function railBtn(k,label,icon,attrs){return '<button type="button" '+attrs+' aria-label="'+E(label)+'"><svg viewBox="0 0 26 20">'+icon+'</svg><span>'+E(label)+'</span></button>'}
function railHTML(){const ok=itemsFor(st.sheet).map(i=>i.k);let h=railBtn('select','Select',SEL_ICON,'data-tool="select" class="rsel"');
 QUICK.filter(k=>ok.includes(k)).forEach(k=>{h+=railBtn(k,QN[k]||IT[k].n,ICON[k]||'','data-item="'+k+'"')});
 h+='<button type="button" class="more" id="moreBtn" aria-expanded="false" aria-controls="morePanel"><svg viewBox="0 0 26 20"><circle cx="6" cy="10" r="2.2" fill="#111"/><circle cx="13" cy="10" r="2.2" fill="#111"/><circle cx="20" cy="10" r="2.2" fill="#111"/></svg><span>More ▾</span></button>';return h}
function moreHTML(){const ok=itemsFor(st.sheet).map(i=>i.k);let h='<div class="mpHead"><b>More items</b><button type="button" id="moreClose" aria-label="Close">✕</button></div>';
 MORE_GROUPS.forEach(([g,ks])=>{const list=ks.filter(k=>ok.includes(k)&&IT[k]&&!QUICK.includes(k));if(!list.length)return;h+='<div class="mpG">'+E(g)+'</div><div class="mpGrid">'+list.map(k=>chipHTML(IT[k])).join('')+'</div>'});return h}
function setMore(open){const p=$('morePanel'),b=$('moreBtn');if(!p)return;p.classList.toggle('show',!!open);if(b){b.setAttribute('aria-expanded',open?'true':'false');b.classList.toggle('open',!!open);const sp=b.querySelector('span');if(sp)sp.textContent=open?'Close ▴':'More ▾'}}
function buildPalettes(){const rl=$('rail');rl.innerHTML=railHTML();
 rl.querySelectorAll('[data-item]').forEach(b=>b.addEventListener('click',()=>{setMore(false);if(st.tool==='draw'&&st.item===b.dataset.item){setTool('select');return}setItem(b.dataset.item)}));
 rl.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{setMore(false);setTool(b.dataset.tool)}));
 $('moreBtn').addEventListener('click',()=>setMore(!$('morePanel').classList.contains('show')));
 const mp=$('morePanel');mp.innerHTML=moreHTML();mp.querySelectorAll('[data-item]').forEach(b=>b.addEventListener('click',()=>{setItem(b.dataset.item);setMore(false)}));$('moreClose').addEventListener('click',()=>setMore(false));
 updateButtons();}
window.__sketchMore=setMore;
function updateButtons(){document.querySelectorAll('[data-item]').forEach(b=>b.classList.toggle('sel',st.tool==='draw'&&b.dataset.item===st.item));{const mb=$('moreBtn');if(mb)mb.classList.toggle('armed',st.tool==='draw'&&!QUICK.includes(st.item))}
 document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===st.tool));
 const dt=$('drawTool');if(dt)dt.innerHTML='<span class="dtI">✏️</span> <span class="dtN">'+E((IT[st.item]||{}).n||'Draw')+'</span>';
 ['undoBtn','undoBtnN'].forEach(id=>$(id).disabled=!S().history.length);['redoBtn','redoBtnN'].forEach(id=>$(id).disabled=!S().future.length);const ft=$('fitToggle');if(ft)ft.textContent=st.view==='whole'?'Drawing area':'Whole sheet';}
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>setTool(b.dataset.tool)));

/* ---------- side panel, forms ---------- */
function openSide(){$('side').classList.add('open');$('backdrop').classList.add('show')}
function closeSide(){$('side').classList.remove('open');$('backdrop').classList.remove('show')}
$('menuBtn').addEventListener('click',()=>$('side').classList.contains('open')?closeSide():openSide());$('backdrop').addEventListener('click',closeSide);$('closeSideBtn').addEventListener('click',closeSide);
function fieldHTML(id,label){const v=st.fields[id]==null?'':st.fields[id];if(/Notes$/.test(id))return '<div class="field"><label for="f_'+id+'">'+E(label)+'</label><textarea id="f_'+id+'" data-f="'+id+'">'+E(v)+'</textarea></div>';
 return '<div class="field"><label for="f_'+id+'">'+E(label)+'</label><input id="f_'+id+'" data-f="'+id+'" value="'+E(v)+'"'+(/Phone/.test(id)?' inputmode="tel"':'')+'></div>';}
function buildFieldForms(){const sh=SH();let h='<div class="field"><label for="salesPick">Pick sales consultant</label><select id="salesPick"><option value="">—</option>'+Object.entries(SALESMEN).map(([k,v])=>'<option value="'+k+'">'+E(v.name)+'</option>').join('')+'</select></div>';
 SHARED.forEach(([id,l])=>{if(id==='salesPhone'&&st.sheet!=='concrete')return;if(/Phone$/.test(id)&&SH().letter)return;h+=fieldHTML(id,l)});$('sharedFields').innerHTML=h;
 let m='';Object.keys(sh.fields).concat(sh.extra||[]).filter(id=>!SHARED.some(s=>s[0]===id)).forEach(id=>{m+=fieldHTML(id,FIELD_LABELS[id]||id)});
 if(sh.checks){m+='<div class="field"><label>Checkboxes</label><div class="row2">'+Object.keys(sh.checks).map(k=>'<label style="display:flex;gap:6px;align-items:center;font-weight:600;color:#111;font-size:13px"><input type="checkbox" data-c="'+k+'" style="width:20px;height:20px;min-height:0;margin:0"'+(st.checks[k]?' checked':'')+'> '+E(CHECK_LABELS[k]||k)+'</label>').join('')+'</div></div>';}
 $('sheetFields').innerHTML=m;
 document.querySelectorAll('[data-f]').forEach(el=>el.addEventListener('input',()=>{st.fields[el.dataset.f]=el.value;if(el.dataset.f==='city')renderAll();persist();renderAll();updateJobLine()}));
 document.querySelectorAll('[data-c]').forEach(el=>el.addEventListener('change',()=>{st.checks[el.dataset.c]=el.checked;persist();renderAll()}));
 $('salesPick').addEventListener('change',e=>{const s=SALESMEN[e.target.value];if(!s)return;st.fields.salesman=s.name;st.fields.salesPhone=s.phone;buildFieldForms();persist();renderAll()});}
function updateJobLine(){const c=st.fields.customerName||'',a=st.fields.jobAddress||'';$('jobLine').textContent=c||a?[c,a].filter(Boolean).join(' • '):'No job picked';
 $('jobBox').innerHTML=jobId?'<b>'+E(c||'Job')+'</b><br>'+E([a,st.fields.city].filter(Boolean).join(', '))+'<br><span class="muted">Saves to this job as a '+E(SH().docLabel||SH().docType)+'.</span>':'No job picked. Pick one to fill the sheet and save to it.';}

/* ---------- local save ---------- */
function storeKey(){return jobId?'agb_sketch_job_'+jobId:'agb_sketch_draft'}
function payload(){const sheets={};Object.keys(st.sheets).forEach(k=>{sheets[k]={objects:st.sheets[k].objects,pxf:st.sheets[k].pxf}});
 return{app:'agb-sketch',v:1,savedAt:new Date().toISOString(),jobId:jobId||null,sheet:st.sheet,fields:st.fields,checks:st.checks,showConcrete:st.showConcrete,sheets};}
let _pt=0;function persist(){clearTimeout(_pt);_pt=setTimeout(persistNow,300)}
function persistNow(){clearTimeout(_pt);_pt=0;try{localStorage.setItem(storeKey(),JSON.stringify(payload()))}catch(e){}}
window.addEventListener('pagehide',persistNow);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persistNow()});
function applyPayload(d,keepUrlFields){if(!d||d.app!=='agb-sketch')return false;Object.keys(st.sheets).forEach(k=>{const s=d.sheets&&d.sheets[k];st.sheets[k]={objects:(s&&s.objects)||[],history:[],future:[],pxf:(s&&s.pxf)||SHEETS[k].pxf||12}});
 st.fields=Object.assign({},d.fields||{});st.checks=Object.assign({},d.checks||{});if(d.showConcrete!=null)st.showConcrete=!!d.showConcrete;if(d.sheet&&SHEETS[d.sheet])st.sheet=d.sheet;st.sel=null;return true;}
function fillFromUrl(overwrite){const q=new URLSearchParams(location.search);const set=(id,v)=>{if(v&&(overwrite||!String(st.fields[id]||'').trim()))st.fields[id]=v};
 set('customerName',q.get('customer'));set('jobAddress',q.get('address'));set('city',q.get('city'));set('homePhone',q.get('phone'));
 const sz=String(q.get('size')||'').toLowerCase().match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/);if(sz){set('cSizeW',sz[1]);set('cSizeL',sz[2]);}
 const sk=String(q.get('sales')||'').toLowerCase();if(SALESMEN[sk]){set('salesman',SALESMEN[sk].name);set('salesPhone',SALESMEN[sk].phone);}}

/* ---------- modal ---------- */
function ask(title,fields,okText){return new Promise(res=>{const bg=$('modalbg'),m=$('modal');
 m.innerHTML='<h3 style="margin:0 0 10px">'+E(title)+'</h3>'+fields.map(f=>'<div class="field"><label for="ask_'+f.id+'">'+E(f.label)+'</label>'+(f.type==='textarea'?'<textarea id="ask_'+f.id+'" placeholder="'+E(f.ph||'')+'">'+E(f.value||'')+'</textarea>':'<input id="ask_'+f.id+'" value="'+E(f.value||'')+'" placeholder="'+E(f.ph||'')+'">')+'</div>').join('')+
  '<div class="row2"><button type="button" id="askCancel">Cancel</button><button type="button" class="navy" id="askOk">'+E(okText||'OK')+'</button></div>';
 bg.classList.add('show');const opened=performance.now();const first=$('ask_'+fields[0].id);if(first){setTimeout(()=>{first.focus();if(first.select)first.select()},30)}
 const done=v=>{bg.classList.remove('show');m.innerHTML='';res(v)};
 $('askCancel').onclick=()=>{if(performance.now()-opened<450)return;done(null)};$('askOk').onclick=()=>{if(performance.now()-opened<450)return;const out={};fields.forEach(f=>out[f.id]=$('ask_'+f.id).value);done(out)};
 m.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter')$('askOk').click()}));});}

/* ---------- Supabase (same project + publishable key as the Drawing App) ---------- */
let _sb=null;function sb(){if(_sb)return _sb;if(!window.supabase)return null;_sb=window.supabase.createClient('https://iomcekniylxfptswcxoi.supabase.co','sb_publishable_G_ZAnQ_CoJjWsn8-HgduLw_IziPWEmn',{auth:{persistSession:true,autoRefreshToken:true}});return _sb}
async function currentUser(){const c=sb();if(!c)return null;try{const s=await c.auth.getSession();if(s&&s.data&&s.data.session)return s.data.session.user;const u=await c.auth.getUser();return u&&u.data&&u.data.user||null}catch(e){return null}}
function setStatus(id,msg,kind){const el=$(id);if(!el)return;el.textContent=msg||'';el.className='status'+(kind?' '+kind:'')}

/* ---------- job picker ---------- */
let _jobs=null;
async function pickJob(msg){const bg=$('modalbg'),m=$('modal');bg.classList.add('show');
 m.innerHTML='<h3 style="margin:0 0 6px">Pick a job</h3>'+(msg?'<div class="muted" style="margin-bottom:6px">'+E(msg)+'</div>':'')+'<input id="jobQ" placeholder="Search name, address or city" style="margin-bottom:8px"><div id="jobList" class="joblist muted">Loading jobs…</div><button type="button" id="jobCancel" style="width:100%;margin-top:6px">Close</button>';
 $('jobCancel').onclick=()=>{bg.classList.remove('show');m.innerHTML=''};
 const user=await currentUser();if(!user){$('jobList').innerHTML='Not signed in. Open the Dashboard, sign in, then come back here.';return}
 try{if(!_jobs){const r=await sb().from('jobs').select('id,customer,address,city,phone,garage_size,salesman_username,status,created_at').is('deleted_at',null).order('created_at',{ascending:false}).limit(500);if(r.error)throw r.error;_jobs=r.data||[]}}
 catch(e){$('jobList').textContent='Could not load jobs: '+(e.message||e);return}
 const draw=()=>{const q=String($('jobQ').value||'').toLowerCase().trim();const list=_jobs.filter(j=>!q||[j.customer,j.address,j.city].join(' ').toLowerCase().includes(q)).slice(0,80);
  $('jobList').innerHTML=list.length?list.map(j=>'<button type="button" data-job="'+E(j.id)+'"><b>'+E(j.customer||'—')+'</b><br><small>'+E([j.address,j.city].filter(Boolean).join(', '))+(j.garage_size?' • '+E(j.garage_size):'')+(j.salesman_username?' • '+E(j.salesman_username):'')+'</small></button>').join(''):'No jobs match.';
  $('jobList').querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>{const j=_jobs.find(x=>String(x.id)===b.dataset.job);bg.classList.remove('show');m.innerHTML='';openJob(j)});};
 $('jobQ').addEventListener('input',draw);draw();}
async function openJob(j){if(!j)return;persistNow();const q=new URLSearchParams();q.set('jobId',j.id);if(j.customer)q.set('customer',j.customer);if(j.address)q.set('address',j.address);if(j.city)q.set('city',j.city);if(j.phone)q.set('phone',j.phone);if(j.garage_size)q.set('size',j.garage_size);if(j.salesman_username)q.set('sales',j.salesman_username);
 history.replaceState(null,'',location.pathname+'?'+q.toString());const prevDraft=jobId?null:payload();jobId=j.id;
 let raw=null;try{raw=localStorage.getItem(storeKey())}catch(e){}
 if(raw&&applyPayload(JSON.parse(raw))){}else if(prevDraft&&Object.values(prevDraft.sheets).some(s=>s.objects.length)){applyPayload(prevDraft);}else{Object.keys(st.sheets).forEach(k=>st.sheets[k]={objects:[],history:[],future:[],pxf:st.sheets[k].pxf||12});st.fields={};st.checks={}}
 fillFromUrl(true);afterLoad();persistNow();await loadFromJob();}

/* ---------- PNG with the sketch data inside (same tEXt method as the Drawing App) ---------- */
const _crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=_crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function pngAddText(png,key,text){const kb=new TextEncoder().encode(key),tb=new TextEncoder().encode(text);const data=new Uint8Array(kb.length+1+tb.length);data.set(kb,0);data[kb.length]=0;data.set(tb,kb.length+1);
 const typ=new TextEncoder().encode('tEXt'),ch=new Uint8Array(12+data.length),dv=new DataView(ch.buffer);dv.setUint32(0,data.length);ch.set(typ,4);ch.set(data,8);const ci=new Uint8Array(4+data.length);ci.set(typ,0);ci.set(data,4);dv.setUint32(8+data.length,crc(ci));
 const iend=png.length-12,out=new Uint8Array(png.length+ch.length);out.set(png.subarray(0,iend),0);out.set(ch,iend);out.set(png.subarray(iend),iend+ch.length);return out}
function pngGetText(png,key){const dv=new DataView(png.buffer,png.byteOffset,png.byteLength);let p=8;while(p+8<=png.length){const len=dv.getUint32(p),typ=String.fromCharCode(...png.subarray(p+4,p+8));if(typ==='tEXt'){const d=png.subarray(p+8,p+8+len),z=d.indexOf(0);if(new TextDecoder().decode(d.subarray(0,z))===key)return new TextDecoder().decode(d.subarray(z+1))}if(typ==='IEND')break;p+=12+len}return null}
function b64(str){const b=new TextEncoder().encode(str);let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)}
function unb64(s){const bin=atob(s),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b)}
window.agbSketchPngText=pngGetText;
function loadImg(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src})}
async function renderCanvas(k){const sh=SH();const c=document.createElement('canvas');c.width=Math.round(sh.w*k);c.height=Math.round(sh.h*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 if(sh.img){const tpl=await loadImg((sh.img.startsWith('data:')?sh.img:sh.img+'?v=1'));x.drawImage(tpl,0,0,c.width,c.height);}
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+c.width+'" height="'+c.height+'" viewBox="0 0 '+sh.w+' '+sh.h+'">'+sheetMarkup(true)+'</svg>';
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const im=await loadImg(url);x.drawImage(im,0,0,c.width,c.height)}finally{URL.revokeObjectURL(url)}return c}
function canvasBlob(c,type,q){return new Promise(r=>c.toBlob(r,type,q))}
function fileStamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())}
function baseName(){return('sketch_'+st.sheet+'_'+String(st.fields.customerName||'drawing').replace(/[^a-z0-9]+/gi,'_').replace(/^_|_$/g,'').slice(0,40)+'_'+fileStamp())}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
async function sketchPng(k){const c=await renderCanvas(k||1.5);const b=await canvasBlob(c,'image/png');const png=new Uint8Array(await b.arrayBuffer());return pngAddText(png,'agbSketch',b64(JSON.stringify(payload())))}

/* ---------- save to the job: bucket job-documents + job_documents row (same as the Drawing App, no schema change) ---------- */
let _saving=false;
async function saveToJob(){persistNow();if(_saving)return;
 if(!jobId){setStatus('saveStatus','Saved on this device. Pick a job to save it to the job.','bad');openSide();return pickJob('Pick the job this sketch belongs to.');}
 const c=sb();if(!c){setStatus('saveStatus','Saved on this device only (no connection).','bad');hint('Saved on this device only',2500);return}
 const user=await currentUser();if(!user){setStatus('saveStatus','Saved on this device only — sign in on the Dashboard to save to the job.','bad');hint('Saved on this device — sign in on the Dashboard to save to the job',3500);return}
 _saving=true;setStatus('saveStatus','Saving to job…');hint('Saving to job…',0);
 try{const sel=st.sel;st.sel=null;const file=await sketchPng(1.5);st.sel=sel;
  const name='sketch_'+st.sheet+'_'+fileStamp()+'.png',path=user.id+'/jobs/'+jobId+'/'+Date.now()+'-'+name;
  let r=await c.storage.from('job-documents').upload(path,new Blob([file],{type:'image/png'}),{upsert:false,contentType:'image/png'});if(r.error)throw r.error;
  r=await c.from('job_documents').insert({job_id:jobId,uploaded_by:user.id,file_name:name,storage_path:path,document_type:SH().docType});if(r.error)throw r.error;
  /* keep one current copy: remove this user's older copies of the same sheet for this job (the new one is already saved) */
  try{const old=await c.from('job_documents').select('id,storage_path,file_name').eq('job_id',jobId).eq('uploaded_by',user.id).like('file_name','sketch\\_'+st.sheet+'\\_%');
   const rows=(old.data||[]).filter(x=>x.storage_path!==path);if(rows.length){await c.from('job_documents').delete().in('id',rows.map(x=>x.id));await c.storage.from('job-documents').remove(rows.map(x=>x.storage_path));}}catch(e){console.warn('old sketch cleanup',e)}
  setStatus('saveStatus','Saved to the job as a '+(SH().docLabel||SH().docType)+' ('+new Date().toLocaleTimeString()+'). It opens on any device.','ok');hint('Saved to job ✓',2200);
 }catch(e){console.warn('sketch job save',e);setStatus('saveStatus','Saved on this device only — job save failed: '+(e.message||e),'bad');hint('Job save failed — saved on this device',3500)}
 finally{_saving=false;renderAll()}}
async function loadFromJob(){if(!jobId)return;const c=sb();if(!c)return;const user=await currentUser();if(!user)return;
 try{const r=await c.from('job_documents').select('*').eq('job_id',jobId).like('file_name','sketch\\_%').order('created_at',{ascending:false}).limit(1);if(r.error||!r.data||!r.data.length)return;
  const doc=r.data[0];const dl=await c.storage.from('job-documents').download(doc.storage_path);if(dl.error)return;const png=new Uint8Array(await dl.data.arrayBuffer());const t=pngGetText(png,'agbSketch');if(!t)return;const srv=JSON.parse(unb64(t));
  const key=storeKey();let local=null;const lraw=localStorage.getItem(key);try{local=lraw?JSON.parse(lraw):null}catch(e){}
  const has=x=>!!x&&Object.values(x.sheets||{}).some(s=>(s.objects||[]).length);if(local&&!has(local))local=null;
  const sT=Date.parse(srv.savedAt||doc.created_at)||0,lT=local?(Date.parse(local.savedAt)||0):0;if(local&&lT>=sT)return;
  if(local)localStorage.setItem(key+'_backup_'+Date.now(),lraw);
  applyPayload(srv);fillFromUrl(false);afterLoad();persistNow();setStatus('saveStatus','Opened the copy saved on the job ('+new Date(sT).toLocaleString()+').','ok');
 }catch(e){console.warn('sketch job load',e)}}

/* ---------- export ---------- */
let _h2p=null;function loadPdfLib(){if(window.html2pdf)return Promise.resolve();if(_h2p)return _h2p;_h2p=new Promise((ok,no)=>{let n=0;const go=()=>{const s=document.createElement('script');s.src='vendor/html2pdf.bundle.min.js?v=1';s.onload=()=>window.html2pdf?ok():no(new Error('PDF library did not load'));s.onerror=()=>{s.remove();if(++n<3)setTimeout(go,800*n);else{_h2p=null;no(new Error('PDF library did not load'))}};document.head.appendChild(s)};go()});return _h2p}
async function exportPdf(){setStatus('exportStatus','Making PDF…');hint('Making PDF…',0);
 try{await loadPdfLib();const sel=st.sel;st.sel=null;const c=await renderCanvas(2);st.sel=sel;
  const tmp=document.createElement('div');const base=await window.html2pdf().set({jsPDF:{unit:'in',format:'letter',orientation:'portrait'}}).from(tmp).toPdf().get('pdf');
  const pdf=base;while(pdf.internal.getNumberOfPages()>1)pdf.deletePage(pdf.internal.getNumberOfPages());pdf.setPage(1);
  const W=8.5,H=11,m=SH().letter?0:0.5,s=Math.min((W-2*m)/c.width,(H-2*m)/c.height),w=c.width*s,h=c.height*s;
  pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',(W-w)/2,(H-h)/2,w,h);
  const blob=pdf.output('blob');download(blob,baseName()+'.pdf');setStatus('exportStatus','PDF downloaded (one letter page).','ok');hint('PDF ready ✓',2000);window._lastPdfPages=pdf.internal.getNumberOfPages();window._lastPdfBlob=blob;
 }catch(e){console.warn(e);setStatus('exportStatus','Could not make the PDF: '+(e.message||e),'bad');hint('PDF failed',2500)}}
async function exportPng(){try{const sel=st.sel;st.sel=null;const png=await sketchPng(2);st.sel=sel;download(new Blob([png],{type:'image/png'}),baseName()+'.png');setStatus('exportStatus','PNG downloaded.','ok')}catch(e){setStatus('exportStatus','Could not make the PNG: '+(e.message||e),'bad')}}

/* ---------- navigation ---------- */
window.goDash=function(){persistNow();location.href='index.html?v='+Date.now()};
window.goDrawingApp=function(){persistNow();const q=new URLSearchParams(location.search);q.set('v',Date.now());location.href='Drawing.html?'+(jobId?q.toString():'fresh=1&v='+Date.now())};

/* ---------- start ---------- */
function afterLoad(){$('sheetSel').value=st.sheet;paper.style.width=SH().w+'px';paper.style.height=SH().h+'px';if(SH().img){$('tpl').style.display='';$('tpl').src=(SH().img.startsWith('data:')?SH().img:SH().img+'?v=1')}else{$('tpl').style.display='none';$('tpl').removeAttribute('src')}buildPalettes();if(!itemsFor(st.sheet).some(i=>i.k===st.item))st.item='garage';updateButtons();{const ss=$('scaleSel'),v=String(pxf());if(![...ss.options].some(o=>o.value===v)){const op=document.createElement('option');op.value=v;op.textContent='1 ft = '+v+' px';ss.appendChild(op)}ss.value=v;}$('showConcreteBox').checked=st.showConcrete;buildFieldForms();updateJobLine();scaleNote();fitArea();renderProps(true)}
function scaleNote(){const d=SH().draw;$('scaleNote').textContent='Drawing scale: the drawing box holds about '+Math.floor(d.w/pxf())+' ft × '+Math.floor(d.h/pxf())+' ft.'}
async function defaultSalesFromLogin(){if(String(st.fields.salesman||'').trim())return;const c=sb();if(!c)return;const u=await currentUser();if(!u)return;try{const r=await c.from('staff_profiles').select('username').eq('id',u.id).maybeSingle();const k=String(r&&r.data&&r.data.username||String(u.email||'').replace(/@absolute-garage\.local$/i,'').split('@')[0]).toLowerCase().trim();
 if(SALESMEN[k]&&!String(st.fields.salesman||'').trim()){st.fields.salesman=SALESMEN[k].name;st.fields.salesPhone=SALESMEN[k].phone;buildFieldForms();persist();renderAll()}}catch(e){}}
function init(){buildPalettes();
 let raw=null;try{raw=localStorage.getItem(storeKey())}catch(e){}if(raw){try{applyPayload(JSON.parse(raw))}catch(e){}}
 fillFromUrl(false);{const qs=new URLSearchParams(location.search).get('sheet');if(qs&&SHEETS[qs])st.sheet=qs;}
 $('sheetSel').addEventListener('change',e=>{persistNow();st.sheet=e.target.value;st.sel=null;afterLoad();persist()});
 $('undoBtn').onclick=undo;$('redoBtn').onclick=redo;
 $('fitBtnW').onclick=fitWhole;$('areaBtnW').onclick=fitArea;$('fitToggle').onclick=()=>{st.view==='whole'?fitArea():fitWhole()};$('undoBtnN').onclick=undo;$('redoBtnN').onclick=redo;
 $('zoomInW').onclick=()=>zoomAt(1.25,vp.clientWidth/2,vp.clientHeight/2);$('zoomOutW').onclick=()=>zoomAt(.8,vp.clientWidth/2,vp.clientHeight/2);
 $('saveBtn').onclick=saveToJob;$('saveBtn2').onclick=saveToJob;$('pickJobBtn').onclick=()=>pickJob();
 ['pdfBtn','pdfBtnW'].forEach(id=>$(id)&&($(id).onclick=exportPdf));$('pngBtn').onclick=exportPng;
 $('clearBtn').onclick=async()=>{const v=await ask('Clear the '+SH().name.toLowerCase()+'?',[{id:'c',label:'Type CLEAR to remove every item on this sheet (Undo brings it back)',value:''}],'Clear');if(v&&/^clear$/i.test(v.c.trim())){snap();S().objects=[];st.sel=null;changed()}};
 $('scaleSel').onchange=e=>{S().pxf=+e.target.value;scaleNote();persist();renderAll();renderProps(true)};
 $('snapChk').onchange=e=>{st.snap=e.target.checked};$('lenChk').onchange=e=>{st.lens=e.target.checked;renderAll()};
 $('fingerPanChk').onchange=e=>{st.fingerPan=e.target.checked;hint(st.fingerPan?'Apple Pencil draws, one finger moves the view.':'Finger and pencil both draw. Two fingers move and zoom.',2600)};
 $('showConcreteBox').onchange=e=>{st.showConcrete=e.target.checked;persist();renderAll()};
 document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.key==='Delete'||e.key==='Backspace')&&st.sel){e.preventDefault();deleteSel()}else if(e.key==='Escape')selectObj(null)});
 let rt=0;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{fitArea()},120)});
 afterLoad();st.tool='select';st.sel=null;updateButtons();
 setTimeout(()=>{loadFromJob();defaultSalesFromLogin()},400);}
window.__sketch={zoomOn:(x,y,k)=>{st.scale=k;st.tx=vp.clientWidth/2-x*k;st.ty=vp.clientHeight*0.28-y*k;st.view='zoom';applyView();renderAll()},flipSel,setMore:(v)=>window.__sketchMore(v),st,R,recognize:R.recognize,renderNow,renderCanvas,sketchPng,pngGetText,unb64,concreteRows,saveToJob,exportPdf,setItem,setTool,fitArea,fitWhole,applyPayload,payload,openJob,selectObj};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
