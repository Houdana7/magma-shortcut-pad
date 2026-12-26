import { TOUCH_DRAG_JS } from "./touchDrag";
import { PAD_QR_JS } from "./padQr";
import {
  DEFAULT_DEVICE_CONFIG,
  LAYOUT_TEMPLATES,
  PRESET_MAP,
  PRESET_ORDER,
} from "../data/presets";
import { DeviceConfig } from "../types/device";
import { encodeM1 } from "./m1Codec";

export const DEFAULT_CLOUDFLARE_URL =
  "https://shy-breeze-2301.nikocyan2023.workers.dev";

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_CLOUDFLARE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Serializes any JSON value into 100% pure ASCII with \uXXXX escapes,
 * AND escapes # / % / < / > so the resulting javascript: URL never gets truncated
 * at # (URL fragment) or corrupted by browser percent-decoding.
 */
function toSafeAsciiJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/[\u007f-\uffff]/g, (ch) => {
      return "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0");
    })
    .replace(/#/g, "\\x23")
    .replace(/%/g, "\\x25")
    .replace(/</g, "\\x3c")
    .replace(/>/g, "\\x3e");
}

function hexToRgb(hex: string): string {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return "rgb(101,157,246)";
  const n = parseInt(m[1], 16);
  return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`;
}

/**
 * Strips newlines so javascript: bookmarklets contain:
 * - ZERO literal '#' (which browsers treat as URL fragment and truncate!)
 * - ZERO literal '%' (which breaks decodeURI() / percent-decoding!)
 * - ZERO newlines
 */
function finalizeBookmarklet(jsBody: string): string {
  const oneLine = jsBody.replace(/\r?\n/g, "");
  return "javascript:" + oneLine;
}

const THEME_RGBS = [
  {
    b: "rgb(101,157,246)",
    bd: "rgb(147,197,253)",
    tn: "rgb(238,244,255)",
    tx: "rgb(29,78,216)",
  },
  {
    b: "rgb(236,112,155)",
    bd: "rgb(249,168,212)",
    tn: "rgb(253,242,248)",
    tx: "rgb(190,24,93)",
  },
  {
    b: "rgb(74,222,128)",
    bd: "rgb(134,239,172)",
    tn: "rgb(240,253,244)",
    tx: "rgb(21,128,61)",
  },
  {
    b: "rgb(167,139,250)",
    bd: "rgb(196,181,253)",
    tn: "rgb(245,243,255)",
    tx: "rgb(109,40,217)",
  },
];

// Label/aria-label/title keyword matchers for UI-click fallback mode on Magma
// (used when a site ignores synthetic KeyboardEvents via isTrusted checks).
const UI_CLICK_MATCHERS = toSafeAsciiJson([
  { kh: "ctrl+z", kw: ["元に戻す", "戻す", "undo"] },
  { kh: "ctrl+y", kw: ["やり直す", "やり直し", "redo"] },
  { kh: "ctrl+shift+z", kw: ["やり直す", "やり直し", "redo"] },
  { kh: "b", kw: ["ブラシ", "ペン", "brush", "pen"] },
  { kh: "e", kw: ["消しゴム", "eraser"] },
  { kh: "i", kw: ["スポイト", "eyedropper", "color picker"] },
  { kh: "l", kw: ["投げ縄", "なげなわ", "lasso"] },
  { kh: "g", kw: ["塗りつぶし", "バケツ", "paint bucket", "fill"] },
  { kh: "space", kw: ["手のひら", "移動", "hand", "pan"] },
  { kh: "h", kw: ["反転", "左右反転", "flip horizontal", "flip"] },
  { kh: "+", kw: ["拡大", "ズームイン", "zoom in"] },
  { kh: "-", kw: ["縮小", "ズームアウト", "zoom out"] },
]);

/**
 * Shared self-contained pure-DOM JS snippet (zero '#', zero '%', pure ASCII)
 * that reads the REAL brush size from Magma's DOM (never guesses/fakes a number)
 * and optionally nudges a React-controlled range/number input when [ / ] keys are ignored.
 */
const REAL_BRUSH_HELPER_JS =
  `function qAll(sel){var out=[],seen=[D];function walk(rt){if(!rt||!rt.querySelectorAll)return;var ns=rt.querySelectorAll(sel);for(var i=0;i<ns.length;i++)out.push(ns[i]);var all=rt.querySelectorAll('*');for(var j=0;j<all.length;j++){var sr=all[j].shadowRoot;if(sr&&seen.indexOf(sr)<0){seen.push(sr);walk(sr);}}}walk(D);return out;}` +
  `function normTxt(s){return String(s||'').replace(/\\u00a0/g,' ').replace(/[\\u00d7\\u2715\\u2716\\uff0a*]/g,'x').replace(/\\s+/g,' ').trim();}` +
  `function readElVal(el){if(!el)return null;var tag=(el.tagName||'').toUpperCase();if(tag==='INPUT'){var v=parseFloat(el.value);return(!isNaN(v)&&v>0&&v<=1000)?Math.round(v):null;}if(el.getAttribute&&el.getAttribute('role')==='slider'){var av=parseFloat(el.getAttribute('aria-valuenow'));return(!isNaN(av)&&av>0&&av<=1000)?Math.round(av):null;}var t=normTxt(el.textContent);if(/^(?:\\u30b5\\u30a4\\u30ba|size)\\s*x\\s*\\d+$/i.test(t)||/^x\\s*\\d+$/i.test(t))return null;var m=t.match(/^(\\d+(?:\\.\\d+)?)\\s*(?:px)?$/i)||t.match(/(\\d+(?:\\.\\d+)?)\\s*px/i);if(m){var nv=parseFloat(m[1]);if(nv>0&&nv<=1000)return Math.round(nv);}return null;}` +
  `function pickRowVal(pr,skipEl,rxBad){var ptx=normTxt(pr.textContent);if(rxBad.test(ptx))return null;var numInp=pr.querySelector('input[type=number]');if(numInp){var nv=readElVal(numInp);if(nv!==null)return {v:nv,el:numInp,row:pr,valMax:1000};}var ctl=pr.querySelector('input[type=range],[role=slider]');if(ctl){var cmx=parseFloat(ctl.getAttribute('aria-valuemax')||ctl.max||'');if(isNaN(cmx)||cmx>=30){var cv=readElVal(ctl);if(cv!==null)return {v:cv,el:ctl,row:pr,valMax:1000};}}var leaves=pr.querySelectorAll('span,div,output,p,input,button,label,strong,b');for(var j=leaves.length-1;j>=0;j--){var lf=leaves[j];if(lf===skipEl||lf.children.length>0)continue;if(lf.tagName==='INPUT'&&lf.type==='range')continue;var lt=normTxt(lf.tagName==='INPUT'?lf.value:lf.textContent);if(/^\\d+(?:\\.\\d+)?(?:px)?$/i.test(lt)){var lv=parseFloat(lt);if(lv>=1&&lv<=1000)return {v:Math.round(lv),el:numInp||ctl||lf,row:pr,valMax:1000};}}return null;}` +
  `function findMagmaSzRow(){` +
  `var ls=qAll('span,div,label,p,strong,b,button,a,td,th');` +
  `var rxStrict=/^(?:\\u30d6\\u30e9\\u30b7\\s*)?(?:\\u30b5\\u30a4\\u30ba|size)(?:\\s*x\\s*\\d+)?$/i;` +
  `var rxLoose=/(?:\\u30b5\\u30a4\\u30ba|\\bsize\\b)/i;` +
  `var rxBad=/\\u6700\\u5c0f|\\u4e0d\\u900f\\u660e|\\u900f\\u660e|\\u6fc3\\u5ea6|\\u624b\\u30d6\\u30ec|\\u624b\\u3076\\u308c|\\u786c\\u5ea6|\\u30ad\\u30e3\\u30f3\\u30d0\\u30b9|\\u30d5\\u30a9\\u30f3\\u30c8|min|opac|alpha|dens|stab|hard|canvas|font/i;` +
  `for(var pass=0;pass<2;pass++){` +
  `for(var i=0;i<ls.length;i++){` +
  `var el=ls[i];if(d.contains(el)||el.children.length>(pass===0?2:3))continue;` +
  `var t=normTxt(el.textContent);if(!t||t.length>(pass===0?18:24)||rxBad.test(t))continue;` +
  `if(pass===0?!rxStrict.test(t):!rxLoose.test(t))continue;` +
  `var rc=el.getBoundingClientRect();if(rc.width<8||rc.height<6)continue;` +
  `var pr=el.parentElement;` +
  `for(var dp=0;dp<4&&pr&&pr!==D.body;dp++){` +
  `var prc=pr.getBoundingClientRect();` +
  `if(prc.height>=14&&prc.height<=72&&prc.width>=70&&prc.width<=480){` +
  `var hit=pickRowVal(pr,el,rxBad);if(hit)return hit;` +
  `if(rxBad.test(normTxt(pr.textContent)))break;}` +
  `pr=pr.parentElement;}}}return null;}` +
  `var szScanT=0,szLast=0;function szShown(e){return !!(e&&e.isConnected!==false&&e.getClientRects().length);}` +
  `function findSzInp(force){` +
  `if(pickedSzEl&&pickedSzEl.isConnected!==false)return {v:readElVal(pickedSzEl),el:pickedSzEl};` +
  `if(!force&&szShown(cachedSzEl)&&!d.contains(cachedSzEl)){var cv0=readElVal(cachedSzEl);if(cv0!==null)return {v:cv0,el:cachedSzEl};}` +
  `if(!force){if(!szScanT&&Date.now()-szLast>8000)szScanT=setTimeout(function(){szScanT=0;szLast=Date.now();findSzInp(1);},2500);return null;}` +
  `var mr=findMagmaSzRow();if(mr){cachedSzEl=mr.el;return mr;}` +
  `var is=qAll('input[type=range],input[type=number],[role=slider]'),bad=/opac|alpha|dens|stab|smooth|hard|spac|angle|zoom|scale|font|canvas|height|layer|frame|min|select|anti|\\u6700\\u5c0f|\\u4e0d\\u900f\\u660e|\\u900f\\u660e|\\u6fc3\\u5ea6|\\u624b\\u3076\\u308c|\\u624b\\u30d6\\u30ec|\\u786c\\u5ea6|\\u9593\\u9694|\\u89d2\\u5ea6|\\u30ba\\u30fc\\u30e0|\\u30ec\\u30a4\\u30e4|\\u9ad8\\u3055|\\u9078\\u629e|\\u30a2\\u30f3\\u30c1|\\u6d41\\u308c|\\u307c\\u304b\\u3057/i,good=/brush\\s*size|\\u30d6\\u30e9\\u30b7\\u30b5\\u30a4\\u30ba|\\u30b5\\u30a4\\u30ba|\\u592a\\u3055|\\bsize\\b|\\bdiameter\\b/i;` +
  `var best=null,bs=7;` +
  `for(var i=0;i<is.length;i++){` +
  `var el=is[i];if(d.contains(el))continue;` +
  `var rc=el.getBoundingClientRect();if(rc.width<4||rc.height<4)continue;` +
  `var v=readElVal(el);if(v===null)continue;` +
  `var mx=parseFloat(el.getAttribute('aria-valuemax')||el.max||'');if(!isNaN(mx)&&mx<30)continue;` +
  `var meta=[el.getAttribute('aria-label')||'',el.getAttribute('title')||'',el.getAttribute('name')||'',el.id||'',el.getAttribute('data-testid')||'',el.getAttribute('placeholder')||''].join(' ');` +
  `var sc=0;if(good.test(meta)&&!bad.test(meta))sc+=12;if(bad.test(meta))sc-=10;` +
  `var pr=el.parentElement;if(pr){var pt=normTxt(pr.textContent);if(pt.length<=36){if(good.test(pt)&&!bad.test(pt))sc+=10;if(bad.test(pt))sc-=10;}var pv=pr.previousElementSibling;if(pv){var pvt=normTxt(pv.textContent);if(pvt.length<=24&&good.test(pvt)&&!bad.test(pvt))sc+=8;}}` +
  `if(el.type==='number'||el.type==='range')sc+=1;` +
  `if(sc>bs){bs=sc;best=el;}}` +
  `if(best)cachedSzEl=best;return best?{v:readElVal(best),el:best}:null;}` +
  `function readSz(force){var info=findSzInp(force);return info&&info.v!==null?info:{v:null,el:null};}` +
  `function setSzInp(inp,target){` +
  `if(!inp)return null;var tag=(inp.tagName||'').toUpperCase();` +
  `if(tag==='INPUT'&&inp.type!=='range'){var mn=isNaN(parseFloat(inp.min))?1:parseFloat(inp.min),mx=isNaN(parseFloat(inp.max))?500:parseFloat(inp.max);var nv=Math.max(mn,Math.min(mx,Math.round(target)));try{var sttr=Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype,'value').set;if(sttr)sttr.call(inp,String(nv));else inp.value=String(nv);}catch(x){inp.value=String(nv);}inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));return nv;}` +
  `return null;}` +
  `function nudgeSzInp(inp,delta){` +
  `if(!inp)return null;var tag=(inp.tagName||'').toUpperCase();` +
  `if(tag==='INPUT'&&inp.type!=='range'){var cur=parseFloat(inp.value);if(isNaN(cur))return null;return setSzInp(inp,cur+delta);}` +
  `return null;}`;

/**
 * Full-featured self-contained inline bookmarklet (pure DOM API, ZERO innerHTML,
 * ZERO '#', ZERO '%', pure ASCII config literal).
 *
 * Matches the in-app FloatingDevice (image_4e575759) feature-for-feature:
 * - Header: 4 theme dots, stopwatch+timer pill (opens Timer Popover with chime),
 *   K/UI mode toggle, ？ (12-page guide modal), 編集 (full edit mode with row/col/scale,
 *   shrink confirm bar, DnD slot swap, cell editor w/ presets/templates/key capture,
 *   M1 share/import), － minimize, × close
 * - Bottom-right diagonal resize grip (65-160%)
 * - Real Magma brush size sync (reads Magma's DOM; displays '--' honestly if undetected;
 *   nudges Magma's slider directly if synthetic [ / ] keys are ignored)
 */
export function buildBookmarkletCode(
  config: DeviceConfig,
  helpUrl: string = `${DEFAULT_CLOUDFLARE_URL}/help.html`
): string {
  const cfgJson = toSafeAsciiJson({
    r: config.rows,
    c: config.cols,
    s: config.slots.map((slot) =>
      slot ? [slot.id, slot.label, slot.keyHint, slot.keyCode || ""] : null
    ),
    sc: config.sizeCol,
    sr: config.sizeStartRow,
    z: config.scale,
    t: config.themeIdx,
  });

  const defJson = toSafeAsciiJson({
    r: DEFAULT_DEVICE_CONFIG.rows,
    c: DEFAULT_DEVICE_CONFIG.cols,
    s: DEFAULT_DEVICE_CONFIG.slots.map((slot) =>
      slot ? [slot.id, slot.label, slot.keyHint, slot.keyCode || ""] : null
    ),
    sc: DEFAULT_DEVICE_CONFIG.sizeCol,
    sr: DEFAULT_DEVICE_CONFIG.sizeStartRow,
    z: DEFAULT_DEVICE_CONFIG.scale,
    t: DEFAULT_DEVICE_CONFIG.themeIdx,
  });

  const themesJson = toSafeAsciiJson(THEME_RGBS);

  const presetsJson = toSafeAsciiJson(
    PRESET_ORDER.map((id) => {
      const p = PRESET_MAP[id];
      return p ? [id, p.label, p.keyHint, p.keyCode || ""] : null;
    }).filter(Boolean)
  );

  const templatesJson = toSafeAsciiJson(
    LAYOUT_TEMPLATES.map((tpl) => ({
      n: tpl.name,
      r: tpl.rows,
      c: tpl.cols,
      s: tpl.slots.map((sl) =>
        sl ? [sl.id, sl.label, sl.keyHint, sl.keyCode || ""] : null
      ),
      sc: tpl.sizeCol,
      sr: tpl.sizeStartRow,
    }))
  );

  const cleanHelpNoScheme = helpUrl.replace(/#.*/, "");
  const safeHelpUrl = toSafeAsciiJson(cleanHelpNoScheme).replace(/\/\//g, "\\x2f\\x2f");
  const code =
    `(function(){try{` +
    `var D=document,W=window,P=String.fromCharCode(37),ID='magma-lh-dev',ex=D.getElementById(ID);if(ex){var same=ex.getAttribute('data-v')==='f';ex.remove();if(same)return;}` +
    `var C=${cfgJson},DEF=${defJson},TH=${themesJson},UM=${UI_CLICK_MATCHERS},PR=${presetsJson},TP=${templatesJson},HURL=${safeHelpUrl};` +
    `var KM={Space:32,Delete:46,Backspace:8,Enter:13,Escape:27,Tab:9,BracketLeft:219,BracketRight:221,Minus:189,Equal:187,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40};` +
    `var SIG=JSON.stringify(C.s)+'|'+C.r+'x'+C.c+'|'+C.t+'|'+C.z;` +
    `function cl(o){return JSON.parse(JSON.stringify(o));}` +
    `var st={x:16,y:16,r:C.r,c:C.c,s:cl(C.s),scCol:C.sc,sr:C.sr,t:C.t||0,sc:C.z||100,min:0,ed:0,pn:0,sel:0,gp:0,bs:null,bsVal:null,bsStep:2,bsIv:150,sec:3600,init:3600,tm:'w',run:1,mut:0,vol:12,md:'k',sh:null,dIdx:null,m1Msg:''};` +
    `try{var sv=JSON.parse(localStorage.getItem('magma-lh-bm-v9')||'null');if(sv){var mxX=Math.max(0,(W.innerWidth||1024)-120),mxY=Math.max(0,(W.innerHeight||768)-48);st.x=Math.max(0,Math.min(mxX,+sv.x||16));st.y=Math.max(0,Math.min(mxY,+sv.y||16));if(sv.md==='u'||sv.md==='k')st.md=sv.md;if(sv.tm==='e'||sv.tm==='w')st.tm=sv.tm;if(sv.init>0){st.init=+sv.init;st.sec=+sv.init;}if(typeof sv.mut==='number')st.mut=sv.mut;if(typeof sv.vol==='number')st.vol=Math.max(0,Math.min(100,sv.vol));if(typeof sv.bsVal==='number'&&sv.bsVal>=1&&sv.bsVal<=500)st.bsVal=Math.round(sv.bsVal);if(typeof sv.bsStep==='number'&&(sv.bsStep===1||sv.bsStep===2||sv.bsStep===5))st.bsStep=sv.bsStep;if(typeof sv.bsIv==='number'&&sv.bsIv>=80&&sv.bsIv<=300)st.bsIv=sv.bsIv;if(sv.sig===SIG&&sv.cfg&&typeof sv.cfg.r==='number'&&typeof sv.cfg.c==='number'&&Array.isArray(sv.cfg.s)){st.r=Math.max(1,Math.min(4,sv.cfg.r));st.c=Math.max(2,Math.min(6,sv.cfg.c));st.s=sv.cfg.s;st.scCol=typeof sv.cfg.scCol==='number'?Math.max(0,Math.min(st.c,sv.cfg.scCol)):C.sc;st.sr=typeof sv.cfg.sr==='number'?Math.max(0,Math.min(st.r-Math.min(2,st.r),sv.cfg.sr)):0;st.t=typeof sv.cfg.t==='number'?Math.max(0,Math.min(3,sv.cfg.t)):0;st.sc=typeof sv.cfg.sc==='number'?Math.max(65,Math.min(160,sv.cfg.sc)):100;}}}catch(e){}` +
    `function save(){try{localStorage.setItem('magma-lh-bm-v9',JSON.stringify({sig:SIG,x:st.x,y:st.y,md:st.md,tm:st.tm,init:st.init,mut:st.mut,vol:st.vol,bsVal:st.bsVal,bsStep:st.bsStep,bsIv:st.bsIv,cfg:{r:st.r,c:st.c,s:st.s,scCol:st.scCol,sr:st.sr,t:st.t,sc:st.sc}}));}catch(e){}}` +
    `function mk(tag,css,txt){var el=D.createElement(tag);if(css)el.style.cssText=css;if(txt!==undefined)el.textContent=txt;return el;}` +
    `function bindTap(el,fn){el.style.touchAction='manipulation';el.style.webkitTapHighlightColor='transparent';el.onmousedown=function(e){e.preventDefault();e.stopPropagation();};var pt=null,lt=0;el.addEventListener('pointerdown',function(e){pt={x:e.clientX,y:e.clientY,id:e.pointerId};e.stopPropagation();if(e.pointerType==='mouse')e.preventDefault();});el.addEventListener('pointercancel',function(){pt=null;});el.addEventListener('pointerup',function(e){if(!pt||pt.id!==e.pointerId)return;var dx=Math.abs(e.clientX-pt.x),dy=Math.abs(e.clientY-pt.y);pt=null;if(dx<12&&dy<12){var nw=Date.now();if(nw-lt>180){lt=nw;e.stopPropagation();fn(e);}}});el.onclick=function(e){e.stopPropagation();if(e.detail===0)fn(e);};}` +
    `var holdTo=null,holdIv=null;` +
    `function stopHold(){if(holdTo){clearTimeout(holdTo);holdTo=null;}if(holdIv){clearInterval(holdIv);holdIv=null;}}` +
    `function bindHold(el,fn){el.style.touchAction='none';el.style.webkitTapHighlightColor='transparent';el.style.webkitUserSelect='none';el.style.webkitTouchCallout='none';el.oncontextmenu=function(e){e.preventDefault();};el.onmousedown=function(e){e.preventDefault();e.stopPropagation();};el.addEventListener('pointerdown',function(e){if(e.button&&e.button>0)return;e.stopPropagation();if(e.pointerType==='mouse')e.preventDefault();stopHold();try{if(el.setPointerCapture)el.setPointerCapture(e.pointerId);}catch(x){}fn();holdTo=setTimeout(function(){holdIv=setInterval(fn,Math.round((st.bsIv||150)*0.8));},280);});el.addEventListener('pointerup',function(e){e.stopPropagation();stopHold();});el.addEventListener('pointercancel',stopHold);el.addEventListener('lostpointercapture',stopHold);el.onclick=function(e){e.stopPropagation();if(e.detail===0)fn();};}` +
    `function getCanvas(){var cs=D.querySelectorAll('canvas'),best=null,ba=0;for(var i=0;i<cs.length;i++){var rc=cs[i].getBoundingClientRect(),a=rc.width*rc.height;if(a>ba){ba=a;best=cs[i];}}return best;}` +
    `function numKc(cd,k){if(KM[cd])return KM[cd];if(/^Key[A-Z]$/.test(cd))return cd.charCodeAt(3);if(/^Digit[0-9]$/.test(cd))return cd.charCodeAt(5);var fm=/^F([1-9]|1[0-2])$/.exec(cd);if(fm)return 111+parseInt(fm[1],10);if(k&&k.length===1)return k.toUpperCase().charCodeAt(0);return 0;}` +
    `function chime(vol){if(vol<=0)return;try{var AC=W.AudioContext||W.webkitAudioContext;if(!AC)return;var cx=new AC(),g0=Math.max(0.01,Math.min(0.35,(vol/100)*0.3));[523.25,659.25,783.99,1046.5].forEach(function(fr,i){var os=cx.createOscillator(),gn=cx.createGain(),t0=cx.currentTime+i*0.14;os.type='sine';os.frequency.setValueAtTime(fr,t0);gn.gain.setValueAtTime(0.0001,t0);gn.gain.exponentialRampToValueAtTime(g0,t0+0.02);gn.gain.exponentialRampToValueAtTime(0.0001,t0+0.42);os.connect(gn);gn.connect(cx.destination);os.start(t0);os.stop(t0+0.45);});}catch(e){}}` +
    `function fmt(n){var m=Math.floor(n/60),s=n-m*60;return(m<10?'0':'')+m+':'+(s<10?'0':'')+s;}` +
    `function encM1(){var ps=[];for(var i=0;i<st.r*st.c;i++){var x=st.s[i];if(!x||!x[1]){ps.push(-1);continue;}var pi=-1;for(var j=0;j<PR.length;j++){if(x[0]===PR[j][0]&&x[1]===PR[j][1]&&x[2]===PR[j][2]&&(x[3]||'')===(PR[j][3]||'')){pi=j;break;}}if(pi>=0)ps.push(pi);else if(x[3])ps.push([x[1],x[2]||'',x[3]]);else ps.push([x[1],x[2]||'']);}var bs=new TextEncoder().encode(JSON.stringify([st.r,st.c,st.scCol,st.sr,st.sc,st.t].concat(ps))),bn='';for(var k=0;k<bs.length;k++)bn+=String.fromCharCode(bs[k]);return 'M1:'+btoa(bn).split('+').join('-').split('\\x2f').join('_').replace(/=+$/,'');}` +
    `function decM1(cd){try{var nm=String(cd||'').trim().replace(/^M1:/i,'').replace(/\\s+/g,'').split('-').join('+').split('_').join('\\x2f');if(!nm)return null;while(nm.length&3)nm+='=';var bn=atob(nm),bs=new Uint8Array(bn.length);for(var i=0;i<bn.length;i++)bs[i]=bn.charCodeAt(i);var p=JSON.parse(new TextDecoder().decode(bs));if(Array.isArray(p)&&p.length>=6){var nr=Math.max(1,Math.min(4,Math.round(p[0]))),nc=Math.max(2,Math.min(6,Math.round(p[1]))),sp=Math.min(2,nr),ns=[];for(var j=0;j<nr*nc;j++){var en=p[6+j];if(typeof en==='number'&&en>=0&&PR[en])ns.push([PR[en][0],PR[en][1],PR[en][2],PR[en][3]||'']);else if(Array.isArray(en)&&typeof en[0]==='string'&&en[0].trim())ns.push(['s-'+j,en[0],en[1]||'',en[2]||'']);else ns.push(null);}return{r:nr,c:nc,s:ns,scCol:typeof p[2]==='number'?Math.max(0,Math.min(nc,Math.round(p[2]))):nc,sr:typeof p[3]==='number'?Math.max(0,Math.min(nr-sp,Math.round(p[3]))):0,sc:typeof p[4]==='number'?Math.max(65,Math.min(160,Math.round(p[4]))):100,t:typeof p[5]==='number'?Math.max(0,Math.min(3,Math.round(p[5]))):0};}if(!p||typeof p.r!=='number'||typeof p.c!=='number'||!Array.isArray(p.s))return null;var r2=Math.max(1,Math.min(4,Math.round(p.r))),c2=Math.max(2,Math.min(6,Math.round(p.c))),sp2=Math.min(2,r2),s2=[];for(var q=0;q<r2*c2;q++){var it=p.s[q];if(it&&it.label)s2.push([it.id||('s-'+q),it.label,it.keyHint||'',it.keyCode||'']);else s2.push(null);}return{r:r2,c:c2,s:s2,scCol:typeof p.sc==='number'?Math.max(0,Math.min(c2,Math.round(p.sc))):c2,sr:typeof p.sr==='number'?Math.max(0,Math.min(r2-sp2,Math.round(p.sr))):0,sc:typeof p.z==='number'?Math.max(65,Math.min(160,Math.round(p.z))):100,t:typeof p.t==='number'?Math.max(0,Math.min(3,Math.round(p.t))):0};}catch(e){return null;}}` +
    `function compRes(nr,nc){nr=Math.max(1,Math.min(4,nr));nc=Math.max(2,Math.min(6,nc));var ns=new Array(nr*nc).fill(null),dp=[];for(var r=0;r<st.r;r++)for(var c=0;c<st.c;c++){var it=st.s[r*st.c+c];if(!it)continue;if(r<nr&&c<nc)ns[r*nc+c]=it;else dp.push(it);}var rel=0,drp=0;for(var i=0;i<dp.length;i++){var em=ns.indexOf(null);if(em!==-1){ns[em]=dp[i];rel++;}else drp++;}var sp=Math.min(2,nr);return{r:nr,c:nc,s:ns,scCol:Math.max(0,Math.min(nc,st.scCol)),sr:Math.max(0,Math.min(nr-sp,st.sr)),rel:rel,drp:drp};}` +
    `var d=mk('div','position:fixed;z-index:2147483640;background:white;border-radius:16px;box-shadow:0 10px 28px rgba(15,23,42,0.22);overflow:visible;font-family:sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;border:1.5px solid rgb(147,197,253);color:rgb(31,41,55);');` +
    `${TOUCH_DRAG_JS}` +
    `touchDrag(d);` +
    `d.id=ID;d.setAttribute('data-v','f');d.onpointerdown=function(e){e.stopPropagation();};d.onmousedown=function(e){e.stopPropagation();};d.addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});d.addEventListener('touchmove',function(e){e.stopPropagation();},{passive:true});d.addEventListener('touchend',function(e){e.stopPropagation();},{passive:true});` +
    `var pickedSzEl=null,cachedSzEl=null,szSel='';` +
    `try{szSel=localStorage.getItem('magma-lh-sz-sel')||'';if(szSel){var pe=D.querySelector(szSel);if(pe&&!d.contains(pe))pickedSzEl=pe;}}catch(e){}` +
    `${REAL_BRUSH_HELPER_JS}` +
    `var tEl=null,bsEl=null,msgEl=null,mt=null,iv=null,biv=null;` +
    `function setBsText(v){if(bsEl)bsEl.textContent=v===null?'--':v+'px';}` +
    `function syncSz(force){var info=readSz(force);if(info.v!==null){st.bs=info.v;setBsText(info.v);}else if(st.bsVal!==null){st.bs=st.bsVal;setBsText(st.bsVal);}else{st.bs=null;setBsText(null);}return info;}` +
    `function flashMsg(txt){if(!msgEl)return;msgEl.textContent=txt;msgEl.style.opacity='1';clearTimeout(mt);mt=setTimeout(function(){if(msgEl)msgEl.style.opacity='0';},2000);}` +
    `function applyAbsSz(val){var nv=Math.max(1,Math.min(500,Math.round(val)));st.bsVal=nv;st.bs=nv;setBsText(nv);save();var info=readSz(0);if(info.el)setSzInp(info.el,nv);flashMsg('\\u30b5\\u30a4\\u30ba '+nv+'px \\u306b\\u8a2d\\u5b9a');}` +
    `function saveSzSel(el){try{var sel=el.id?'\\x23'+el.id:(el.getAttribute('data-testid')?'[data-testid=\"'+el.getAttribute('data-testid')+'\"]':(el.getAttribute('aria-label')?'[aria-label=\"'+el.getAttribute('aria-label')+'\"]':(el.getAttribute('name')?'input[name=\"'+el.getAttribute('name')+'\"]':'')));if(sel)localStorage.setItem('magma-lh-sz-sel',sel);}catch(e){}}` +
    `function pickSz(){flashMsg('Magma\\u306e\\u30b5\\u30a4\\u30ba\\u6570\\u5024\\u3092\\u30bf\\u30c3\\u30d7 (Esc\\u53d6\\u6d88)');function cln(){W.removeEventListener('click',onCk,true);W.removeEventListener('keydown',onEs,true);}function onEs(ev){if(ev.key==='Escape'){cln();flashMsg('\\u9023\\u52d5\\u30ad\\u30e3\\u30f3\\u30bb\\u30eb');}}function onCk(ev){if(d.contains(ev.target))return;ev.preventDefault();ev.stopPropagation();cln();var tg=ev.target,cand=null;if(tg&&tg.matches&&tg.matches('input[type=range],input[type=number],[role=slider]'))cand=tg;else if(tg&&tg.querySelector)cand=tg.querySelector('input[type=range],input[type=number],[role=slider]');if(!cand&&tg&&tg.parentElement&&tg.parentElement.querySelector)cand=tg.parentElement.querySelector('input[type=range],input[type=number],[role=slider]');var chosen=cand||tg;var v=readElVal(chosen);if(v===null&&tg&&tg.querySelectorAll){var lfs=tg.querySelectorAll('span,div,output,p,input');for(var j=lfs.length-1;j>=0;j--){var lf=lfs[j];if(lf.children.length===0){var lv=readElVal(lf);if(lv!==null){chosen=lf;v=lv;break;}}}}if(v===null){var hint=(tg&&tg.tagName?tg.tagName:'?')+':'+normTxt(tg&&tg.textContent).slice(0,12);flashMsg('\\u6570\\u5024\\u672a\\u691c\\u51fa ('+hint+')');return;}pickedSzEl=chosen;cachedSzEl=chosen;saveSzSel(chosen);st.pn=0;syncSz(0);render();flashMsg('\\u30b5\\u30a4\\u30ba\\u9023\\u52d5OK: '+v+'px');}W.addEventListener('click',onCk,true);W.addEventListener('keydown',onEs,true);}` +
    `function tryUiClick(h,lbl){var low=String(h||'').trim().toLowerCase(),kws=[];for(var i=0;i<UM.length;i++){if(UM[i].kh===low){kws=UM[i].kw;break;}}if(lbl)kws=kws.concat([String(lbl).toLowerCase()]);if(!kws.length)return 0;var els=D.querySelectorAll('button,[role=button]');for(var j=0;j<els.length;j++){var el=els[j];if(d.contains(el))continue;var rc=el.getBoundingClientRect();if(rc.width<8||rc.height<8)continue;var meta=((el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||'')+' '+(el.getAttribute('data-tooltip')||'')+' '+(el.getAttribute('data-testid')||'')+' '+(el.textContent||'')).toLowerCase();for(var n=0;n<kws.length;n++){if(meta.indexOf(kws[n])>=0){el.click();flashMsg('UI: '+(lbl||h));return 1;}}}return 0;}` +
    `function fireKey(tg,type,init,kc){var ev=new KeyboardEvent(type,init);if(kc){try{Object.defineProperty(ev,'keyCode',{get:function(){return kc;}});Object.defineProperty(ev,'which',{get:function(){return kc;}});}catch(x){}}tg.dispatchEvent(ev);}` +
    `function send(h,c,lbl){` +
    `if(st.md==='u'){if(tryUiClick(h,lbl))return;flashMsg('UI\\u672a\\u767a\\u898b->K\\u9001\\u4fe1');}` +
    `var ps=String(h||'').split('+').map(function(p){return p.trim();}).filter(Boolean);` +
    `var ct=0,sh=0,al=0,mkKey='';if(!ps.length&&String(h).trim()==='+')mkKey='+';` +
    `ps.forEach(function(p){var l=p.toLowerCase();if(l==='ctrl'||l==='control')ct=1;else if(l==='shift')sh=1;else if(l==='alt'||l==='option')al=1;else mkKey=p;});` +
    `var k=mkKey,cd=c||'';` +
    `if(mkKey.toLowerCase()==='space'){k=' ';cd='Space';}` +
    `else if(mkKey.toLowerCase()==='del'||mkKey.toLowerCase()==='delete'){k='Delete';cd='Delete';}` +
    `else if(mkKey==='['){k='[';cd='BracketLeft';}` +
    `else if(mkKey===']'){k=']';cd='BracketRight';}` +
    `else if(mkKey==='+'){k='+';cd='Equal';}` +
    `else if(mkKey==='-'){k='-';cd='Minus';}` +
    `else if(mkKey.length===1&&/[a-zA-Z]/.test(mkKey)){k=sh?mkKey.toUpperCase():mkKey.toLowerCase();cd=cd||'Key'+mkKey.toUpperCase();}` +
    `else if(mkKey.length===1&&/[0-9]/.test(mkKey)){k=mkKey;cd=cd||'Digit'+mkKey;}` +
    `var kc=numKc(cd,k),mac=/Mac|iPhone|iPad/i.test(navigator.platform||navigator.userAgent||'');` +
    `var tg=getCanvas()||((D.activeElement&&!d.contains(D.activeElement))?D.activeElement:D.body);` +
    `var init={key:k,code:cd,keyCode:kc,which:kc,ctrlKey:!!ct,metaKey:!!(mac&&ct),shiftKey:!!sh,altKey:!!al,bubbles:true,cancelable:true,composed:true,view:W};` +
    `fireKey(tg,'keydown',init,kc);fireKey(tg,'keyup',init,kc);` +
    `if(st.md==='k')flashMsg('K: '+h+(tg.tagName==='CANVAS'?' (canvas)':' (doc)'));` +
    `}` +
    `function applySz(dir){` +
    `var step=st.bsStep||2,delta=dir>0?step:-step,info=readSz(0);` +
    `if(info.el&&(pickedSzEl===info.el||info.el.tagName==='INPUT'||info.el.getAttribute('role')==='slider')){` +
    `var nv=nudgeSzInp(info.el,delta);` +
    `if(nv!==null){st.bs=nv;setBsText(nv);flashMsg((dir>0?'+':'')+delta+'px');return;}` +
    `if(info.v!==null){var nx=Math.max(1,Math.min(500,info.v+delta));st.bs=nx;setBsText(nx);}` +
    `}` +
    `send(dir>0?']':'[',dir>0?'BracketRight':'BracketLeft',dir>0?'\\u62e1\\u5927':'\\u7e2e\\u5c0f');` +
    `if(info.v!==null){var nx2=Math.max(1,Math.min(500,info.v+delta));st.bs=nx2;setBsText(nx2);}` +
    `else if(st.bsVal!==null){st.bsVal=Math.max(1,Math.min(500,st.bsVal+delta));st.bs=st.bsVal;setBsText(st.bsVal);flashMsg((dir>0?'+':'')+delta+'px ('+st.bsVal+'px)');}` +
    `setTimeout(function(){var af=readSz(0);if(af.v!==null){st.bs=af.v;setBsText(af.v);}},35);}` +
    `function smBtn(txt,fn,bg,fg,bd){var b=mk('button','height:26px;padding:0 8px;border-radius:7px;border:1px solid '+(bd||'rgb(203,213,225)')+';background:'+(bg||'white')+';color:'+(fg||'rgb(31,41,55)')+';font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;',txt);b.type='button';bindTap(b,fn);return b;}` +
    `function buildTimerPop(th){` +
    `var p=mk('div','display:flex;flex-direction:column;gap:8px;');` +
    `var h=mk('div','display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:'+th.tx+';','\\u30bf\\u30a4\\u30de\\u30fc\\u8a2d\\u5b9a');` +
    `h.appendChild(smBtn('\\u00d7',function(){st.pn=0;render();}));p.appendChild(h);` +
    `var r1=mk('div','display:flex;gap:6px;');` +
    `r1.appendChild(smBtn(st.mut?'\\u30df\\u30e5\\u30fc\\u30c8\\u4e2d':'\\u97f3\\u3042\\u308a',function(){st.mut=st.mut?0:1;save();render();},st.mut?'rgb(254,242,242)':'rgb(239,246,255)',st.mut?'rgb(185,28,28)':th.tx));` +
    `r1.appendChild(smBtn('\\u30c6\\u30b9\\u30c8\\u9cf4\\u3089\\u3059',function(){chime(st.vol);}));p.appendChild(r1);` +
    `var vr=mk('div','display:flex;align-items:center;gap:6px;font-size:11px;color:rgb(71,85,105);');` +
    `var sl=D.createElement('input');sl.type='range';sl.min='0';sl.max='100';sl.value=String(st.vol);sl.style.cssText='flex:1;cursor:pointer;';` +
    `var vl=mk('span','min-width:34px;text-align:right;font-variant-numeric:tabular-nums;',st.vol+P);` +
    `sl.oninput=function(){st.vol=+sl.value;vl.textContent=st.vol+P;save();};vr.appendChild(mk('span','','\\u97f3\\u91cf'));vr.appendChild(sl);vr.appendChild(vl);p.appendChild(vr);` +
    `var mr=mk('div','display:flex;gap:6px;');` +
    `mr.appendChild(smBtn('\\u30ab\\u30a6\\u30f3\\u30c8\\u30c0\\u30a6\\u30f3',function(){st.tm='w';st.sec=st.init;save();render();},st.tm==='w'?th.b:'white',st.tm==='w'?'white':'rgb(51,65,85)',st.tm==='w'?th.b:'rgb(203,213,225)'));` +
    `mr.appendChild(smBtn('\\u30ab\\u30a6\\u30f3\\u30c8\\u30a2\\u30c3\\u30d7',function(){st.tm='e';st.sec=0;save();render();},st.tm==='e'?th.b:'white',st.tm==='e'?'white':'rgb(51,65,85)',st.tm==='e'?th.b:'rgb(203,213,225)'));p.appendChild(mr);` +
    `var pr=mk('div','display:grid;grid-template-columns:repeat(4,1fr);gap:4px;');` +
    `[60,30,15,5].forEach(function(mn){pr.appendChild(smBtn(mn+'\\u5206',function(){st.tm='w';st.init=mn*60;st.sec=mn*60;st.run=1;save();render();}));});p.appendChild(pr);` +
    `var cr=mk('div','display:flex;gap:4px;align-items:center;');` +
    `var ci=D.createElement('input');ci.type='number';ci.min='1';ci.max='600';ci.value=String(Math.round(st.init/60));ci.style.cssText='width:64px;height:24px;border:1px solid rgb(203,213,225);border-radius:6px;padding:0 6px;font-size:11px;color:rgb(15,23,42);background:white;';` +
    `cr.appendChild(ci);cr.appendChild(mk('span','font-size:11px;','\\u5206'));` +
    `cr.appendChild(smBtn('\\u30bb\\u30c3\\u30c8',function(){var v=Math.max(1,Math.min(600,parseInt(ci.value,10)||60));st.tm='w';st.init=v*60;st.sec=v*60;st.run=1;save();render();},th.tn,th.tx,th.bd));p.appendChild(cr);` +
    `var ac=mk('div','display:flex;gap:6px;');` +
    `ac.appendChild(smBtn(st.run?'\\u4e00\\u6642\\u505c\\u6b62':'\\u30b9\\u30bf\\u30fc\\u30c8',function(){st.run=st.run?0:1;render();},th.b,'white',th.b));` +
    `ac.appendChild(smBtn('\\u30ea\\u30bb\\u30c3\\u30c8',function(){st.sec=st.tm==='w'?st.init:0;render();}));p.appendChild(ac);` +
    `p.appendChild(alRow());return p;}` +
    `function buildCellPop(th){` +
    `var idx=st.sel,cur=st.s[idx],p=mk('div','display:flex;flex-direction:column;gap:7px;');` +
    `var h=mk('div','display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:'+th.tx+';','\\u67a0 \\x23'+(idx+1)+' \\u6a5f\\u80fd\\u5272\\u308a\\u5f53\\u3066');` +
    `h.appendChild(smBtn('\\u00d7',function(){st.pn=0;render();}));p.appendChild(h);` +
    `var lb=D.createElement('input');lb.type='text';lb.placeholder='\\u8868\\u793a\\u540d';lb.value=cur?cur[1]:'';lb.style.cssText='height:26px;border:1px solid rgb(203,213,225);border-radius:6px;padding:0 6px;font-size:11px;background:white;color:rgb(15,23,42);';` +
    `var kh=D.createElement('input');kh.type='text';kh.placeholder='\\u30ad\\u30fc (\\u4f8b: Ctrl+Z / B)';kh.value=cur?cur[2]:'';kh.style.cssText='height:26px;border:1px solid rgb(203,213,225);border-radius:6px;padding:0 6px;font-size:11px;background:white;color:rgb(15,23,42);';` +
    `var kc=cur?cur[3]:'';` +
    `kh.onkeydown=function(e){if(['Control','Shift','Alt','Meta'].indexOf(e.key)>=0)return;e.preventDefault();e.stopPropagation();var ms=[];if(e.ctrlKey)ms.push('Ctrl');if(e.shiftKey)ms.push('Shift');if(e.altKey)ms.push('Alt');var kl=e.key===' '?'Space':e.key==='Delete'?'Del':e.key==='Escape'?'Esc':(e.key.length===1?e.key.toUpperCase():e.key);ms.push(kl);kh.value=ms.join('+');kc=e.code||'';};` +
    `var sel=D.createElement('select');sel.style.cssText='height:26px;border:1px solid rgb(203,213,225);border-radius:6px;padding:0 4px;font-size:11px;background:white;color:rgb(15,23,42);';` +
    `var opt0=D.createElement('option');opt0.value='__empty__';opt0.textContent='\\u7a7a\\u304d\\u67a0 (\\u30d6\\u30e9\\u30f3\\u30af)';sel.appendChild(opt0);` +
    `PR.forEach(function(it){var o=D.createElement('option');o.value=it[0];o.textContent=it[1]+' ('+it[2]+')';sel.appendChild(o);});` +
    `sel.onchange=function(){if(sel.value==='__empty__'){lb.value='';kh.value='';kc='';return;}for(var i=0;i<PR.length;i++){if(PR[i][0]===sel.value){lb.value=PR[i][1];kh.value=PR[i][2];kc=PR[i][3];break;}}};` +
    `p.appendChild(mk('span','font-size:10px;color:rgb(100,116,139);','\\u30d7\\u30ea\\u30bb\\u30c3\\u30c8\\u9078\\u629e'));p.appendChild(sel);` +
    `p.appendChild(mk('span','font-size:10px;color:rgb(100,116,139);','\\u8868\\u793a\\u540d'));p.appendChild(lb);` +
    `p.appendChild(mk('span','font-size:10px;color:rgb(100,116,139);','\\u30ad\\u30fc\\uff08\\u6b04\\u3067\\u76f4\\u63a5\\u62bc\\u3057\\u3066\\u53d6\\u5f97\\u53ef\\uff09'));p.appendChild(kh);` +
    `var bt=mk('div','display:flex;gap:6px;');` +
    `bt.appendChild(smBtn('\\u5b8c\\u4e86',function(){var v=lb.value.trim();st.s[idx]=v?[cur?cur[0]:('c-'+idx),v,kh.value.trim(),kc]:null;save();st.pn=0;render();},th.b,'white',th.b));` +
    `bt.appendChild(smBtn('\\u7a7a\\u306b\\u3059\\u308b',function(){st.s[idx]=null;save();st.pn=0;render();}));p.appendChild(bt);` +
    `p.appendChild(mk('span','font-size:10px;color:rgb(100,116,139);margin-top:2px;','\\u914d\\u7f6e\\u30c6\\u30f3\\u30d7\\u30ec\\u30fc\\u30c8'));` +
    `var tr=mk('div','display:flex;flex-direction:column;gap:4px;');` +
    `TP.forEach(function(tp){tr.appendChild(smBtn(tp.n,function(){st.r=tp.r;st.c=tp.c;st.s=cl(tp.s);st.scCol=tp.sc;st.sr=tp.sr;save();st.pn=0;render();},th.tn,th.tx,th.bd));});` +
    `p.appendChild(tr);return p;}` +
    `${PAD_QR_JS}` +
    `function buildSharePop(th){` +
    `var p=mk('div','display:flex;flex-direction:column;gap:7px;');` +
    `var h=mk('div','display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:'+th.tx+';','M1 \\u5171\\u6709\\u30b3\\u30fc\\u30c9');` +
    `h.appendChild(smBtn('\\u00d7',function(){st.pn=0;render();}));p.appendChild(h);` +
    `var ta=D.createElement('textarea');ta.value=encM1();ta.style.cssText='height:74px;border:1px solid rgb(203,213,225);border-radius:6px;padding:6px;font:11px monospace;resize:none;background:rgb(248,250,252);color:rgb(15,23,42);';p.appendChild(ta);` +
    `var ac=mk('div','display:flex;gap:6px;');` +
    `ac.appendChild(smBtn('M1\\u30b3\\u30d4\\u30fc',function(){try{navigator.clipboard.writeText(ta.value);}catch(x){}st.m1Msg='\\u30b3\\u30d4\\u30fc\\u3057\\u307e\\u3057\\u305f';render();},th.b,'white',th.b));` +
    `ac.appendChild(smBtn('\\u8aad\\u8fbc',function(){var dc=decM1(ta.value);if(dc){st.r=dc.r;st.c=dc.c;st.s=dc.s;st.scCol=dc.scCol;st.sr=dc.sr;st.sc=dc.sc;st.t=dc.t;st.m1Msg='\\u5fa9\\u5143\\u3057\\u307e\\u3057\\u305f';save();}else{st.m1Msg='\\u30b3\\u30fc\\u30c9\\u304c\\u4e0d\\u6b63\\u3067\\u3059';}render();}));` +
    `p.appendChild(ac);var qa=mk('div','display:flex;gap:6px;align-items:center;flex-wrap:wrap;');qa.appendChild(smBtn('QR\\u753b\\u50cf\\u3092\\u4fdd\\u5b58',function(){if(!qrSave(encM1())){st.m1Msg='\\u8a2d\\u5b9a\\u304c\\u9577\\u3059\\u304e\\u3066QR\\u306b\\u3067\\u304d\\u307e\\u305b\\u3093';render();}}));var fl=mk('label','font-size:11px;font-weight:600;border:1px solid rgb(203,213,225);border-radius:7px;padding:5px 8px;cursor:pointer;','QR\\u753b\\u50cf\\u3092\\u8aad\\u8fbc');var fi=D.createElement('input');fi.type='file';fi.accept='image/*';fi.style.display='none';fi.onchange=function(){if(fi.files[0])qrLoad(fi.files[0],function(cd){var dc=cd&&decM1(cd);if(dc){st.r=dc.r;st.c=dc.c;st.s=dc.s;st.scCol=dc.scCol;st.sr=dc.sr;st.sc=dc.sc;st.t=dc.t;st.m1Msg='\\u5fa9\\u5143\\u3057\\u307e\\u3057\\u305f';save();}else{st.m1Msg='\\u753b\\u50cf\\u304b\\u3089\\u8aad\\u3081\\u307e\\u305b\\u3093';}render();});};fl.appendChild(fi);qa.appendChild(fl);p.appendChild(qa);if(st.m1Msg)p.appendChild(mk('div','font-size:10px;color:'+th.tx+';',st.m1Msg));return p;}` +
    `function buildHelpPop(){` +
    `var p=mk('div','display:flex;flex-direction:column;gap:8px;color:rgb(226,232,240);');` +
    `var h=mk('div','display:flex;justify-content:space-between;align-items:center;gap:8px;');` +
    `h.appendChild(mk('div','font-size:13px;font-weight:700;color:white;','\\u30af\\u30a4\\u30c3\\u30af\\u30d8\\u30eb\\u30d7'));` +
    `h.appendChild(smBtn('\\u00d7',function(){st.pn=0;render();},'rgb(51,65,85)','white','rgb(71,85,105)'));p.appendChild(h);` +
    `var bx=mk('div','background:rgb(30,41,59);border:1px solid rgb(51,65,85);border-radius:10px;padding:8px 10px;font-size:11px;line-height:1.55;display:flex;flex-direction:column;gap:4px;');` +
    `bx.appendChild(mk('div','','\\u2460 \\u4e0a\\u90e8\\u30d0\\u30fc\\u3067\\u79fb\\u52d5 / \\u53f3\\u4e0b\\u89d2\\u3067\\u5927\\u304d\\u3055\\u5909\\u66f4'));` +
    `bx.appendChild(mk('div','','\\u2461 K=\\u30ad\\u30fc\\u9001\\u4fe1 / UI=\\u30c4\\u30fc\\u30eb\\u76f4\\u63a5\\u30bf\\u30c3\\u30d7'));` +
    `bx.appendChild(mk('div','','\\u2462 \\u4e2d\\u592e\\u306e -- \\u3092\\u30bf\\u30c3\\u30d7\\u2192Magma\\u306e\\u6570\\u5024\\u6b04\\u3092\\u30bf\\u30c3\\u30d7\\u3067\\u9023\\u52d5'));` +
    `p.appendChild(bx);` +
    `var lk=D.createElement('a');lk.href=HURL;lk.target='_blank';lk.rel='noopener';lk.style.cssText='display:block;text-align:center;background:rgb(59,130,246);color:white;text-decoration:none;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700;touch-action:manipulation;';lk.textContent='\\u56f3\\u89e3\\u30d8\\u30eb\\u30d7\\uff08\\u516812\\u30da\\u30fc\\u30b8\\uff09\\u3092\\u958b\\u304f \\u2197';` +
    `p.appendChild(lk);` +
    `p.appendChild(mk('div','font-size:10px;color:rgb(148,163,184);text-align:center;','help.html \\u3092\\u4fdd\\u5b58\\u3057\\u3066Cloudflare/Drive\\u306b\\u914d\\u7f6e\\u53ef'));` +
    `return p;}` +
    `function buildSizePop(th){` +
    `var p=mk('div','display:flex;flex-direction:column;gap:8px;');` +
    `var h=mk('div','display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:'+th.tx+';','\\u30d6\\u30e9\\u30b7\\u30b5\\u30a4\\u30ba\\u8a2d\\u5b9a');` +
    `h.appendChild(smBtn('\\u00d7',function(){st.pn=0;render();}));p.appendChild(h);` +
    `p.appendChild(mk('div','font-size:10px;color:rgb(100,116,139);line-height:1.4;','\\u521d\\u671f\\u5024\\u3092\\u5165\\u529b\\u3059\\u308b\\u304b\\u3001Magma\\u306e\\u6570\\u5024\\u3068\\u9023\\u52d5\\u3057\\u3066\\u304f\\u3060\\u3055\\u3044\\u3002\\u25b2\\u25bc\\u306f\\u9577\\u62bc\\u3057\\u3067\\u3086\\u3063\\u304f\\u308a\\u9023\\u7d9a\\u5909\\u5316\\u3057\\u307e\\u3059\\u3002'));` +
    `var ir=mk('div','display:flex;gap:5px;align-items:center;');` +
    `var ni=D.createElement('input');ni.type='number';ni.inputMode='numeric';ni.min='1';ni.max='500';ni.placeholder='\\u4f8b: 60';ni.value=st.bs!==null?String(st.bs):(st.bsVal!==null?String(st.bsVal):'');ni.style.cssText='flex:1;min-width:0;height:30px;border:1.5px solid '+th.bd+';border-radius:8px;padding:0 8px;font-size:13px;font-weight:700;color:rgb(15,23,42);background:white;';` +
    `ni.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter'){var vv=parseInt(ni.value,10);if(vv>=1){applyAbsSz(vv);st.pn=0;render();}}};` +
    `ir.appendChild(ni);ir.appendChild(mk('span','font-size:11px;font-weight:600;color:rgb(71,85,105);','px'));` +
    `ir.appendChild(smBtn('\\u8a2d\\u5b9a',function(){var vv=parseInt(ni.value,10);if(vv>=1){applyAbsSz(vv);st.pn=0;render();}else{flashMsg('1\\u301c500\\u3092\\u5165\\u529b');}},th.b,'white',th.b));` +
    `p.appendChild(ir);` +
    `var pr=mk('div','display:grid;grid-template-columns:repeat(5,1fr);gap:4px;');` +
    `[5,15,30,60,100].forEach(function(vv){pr.appendChild(smBtn(String(vv),function(){applyAbsSz(vv);st.pn=0;render();},st.bs===vv?th.tn:'white',st.bs===vv?th.tx:'rgb(51,65,85)',st.bs===vv?th.b:'rgb(203,213,225)'));});` +
    `p.appendChild(pr);` +
    `var srRow=mk('div','display:flex;align-items:center;gap:4px;font-size:10px;color:rgb(71,85,105);');` +
    `srRow.appendChild(mk('span','white-space:nowrap;','1\\u56de\\u306e\\u5e45'));` +
    `[1,2,5].forEach(function(sp){srRow.appendChild(smBtn('\\u00b1'+sp,function(){st.bsStep=sp;save();render();},st.bsStep===sp?th.b:'white',st.bsStep===sp?'white':'rgb(51,65,85)',st.bsStep===sp?th.b:'rgb(203,213,225)'));});` +
    `p.appendChild(srRow);` +
    `var spRow=mk('div','display:flex;align-items:center;gap:4px;font-size:10px;color:rgb(71,85,105);');` +
    `spRow.appendChild(mk('span','white-space:nowrap;','\\u9577\\u62bc\\u3057'));` +
    `[[220,'\\u3086\\u3063\\u304f\\u308a'],[150,'\\u6a19\\u6e96'],[90,'\\u901f\\u3081']].forEach(function(it){spRow.appendChild(smBtn(it[1],function(){st.bsIv=it[0];save();render();},st.bsIv===it[0]?th.b:'white',st.bsIv===it[0]?'white':'rgb(51,65,85)',st.bsIv===it[0]?th.b:'rgb(203,213,225)'));});` +
    `p.appendChild(spRow);` +
    `p.appendChild(smBtn('Magma\\u306e\\u6570\\u5024\\u3068\\u9023\\u52d5 (\\u30bf\\u30c3\\u30d7)',function(){st.pn=0;render();pickSz();},th.tn,th.tx,th.bd));` +
    `return p;}` +
    `var AK='magma-lh-alarm',al='',ring=0,fired='';try{al=localStorage.getItem(AK)||'';}catch(x){}function render(){render0();if(ring){var b=mk('button','display:block;align-self:stretch;width:-webkit-fill-available;border:0;padding:8px;background:rgb(254,215,170);color:rgb(154,52,18);font:700 12px sans-serif;','\\u305d\\u308d\\u305d\\u308d\\u6642\\u9593\\u3067\\u3059\\uff08'+al+'\\uff09\\u30bf\\u30c3\\u30d7\\u3067\\u9589\\u3058\\u308b');b.type='button';bindTap(b,function(){ring=0;render();});d.appendChild(b);}}function alRow(){var w=mk('div','display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px;font-weight:600;border-top:1px solid rgb(226,232,240);padding-top:6px;');w.appendChild(mk('span','','\\u304a\\u77e5\\u3089\\u305b\\u6642\\u523b'));var n=D.createElement('input');n.type='time';n.value=al;n.style.cssText='height:30px;border:1px solid rgb(203,213,225);border-radius:6px;background:white;color:rgb(30,41,59);';n.onkeydown=function(v){v.stopPropagation();};n.onchange=function(){al=n.value;fired='';ring=0;try{localStorage.setItem(AK,al);}catch(x){}flashMsg(al?al+' \\u306b\\u304a\\u77e5\\u3089\\u305b\\u3057\\u307e\\u3059':'\\u304a\\u77e5\\u3089\\u305b\\u3092\\u89e3\\u9664');};w.appendChild(n);return w;}var at=setInterval(function(){if(!D.getElementById(ID)){clearInterval(at);return;}if(!al)return;var t=new Date(),h=t.getHours(),m=t.getMinutes(),now=(h<10?'0':'')+h+':'+(m<10?'0':'')+m,key=t.toDateString()+al;if(now===al&&fired!==key){fired=key;ring=1;st.min=0;if(!st.mut&&st.vol>0)chime(st.vol);render();}},1000);function render0(){` +
    `var th=TH[st.t]||TH[0],sf=st.sc/100;` +
    `var bw=st.c<=2?360:Math.min(640,360+(st.c-2)*86);` +
    `var dw=Math.round(bw*sf);` +
    `d.style.left=st.x+'px';d.style.top=st.y+'px';d.style.width=dw+'px';d.style.borderColor=th.bd;` +
    `while(d.firstChild)d.removeChild(d.firstChild);` +
    `var hd=mk('div','background:'+th.b+';color:white;padding:7px 10px;border-radius:'+(st.min?'14px':'14px 14px 0 0')+';display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:grab;touch-action:none;');` +
    `var hl=mk('div','display:flex;align-items:center;gap:5px;');` +
    `TH.forEach(function(o,i){var dot=mk('span','width:15px;height:15px;border-radius:99px;background:'+o.b+';border:'+(i===st.t?'2px solid white':'1.5px solid rgba(255,255,255,0.75)')+';cursor:pointer;display:inline-block;flex-shrink:0;');bindTap(dot,function(){st.t=i;save();render();});hl.appendChild(dot);});` +
    `tEl=mk('span','background:'+(st.run?'rgba(255,255,255,0.25)':'rgba(15,23,42,0.35)')+';padding:2px 8px;border-radius:99px;font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;','\\u23f1 '+fmt(st.sec));` +
    `bindTap(tEl,function(){st.pn=st.pn==='timer'?0:'timer';render();});` +
    `hl.appendChild(tEl);` +
    `var hr=mk('div','display:flex;align-items:center;gap:3px;');` +
    `var bmd=mk('button','background:'+(st.md==='u'?'white':'rgba(255,255,255,0.25)')+';border:none;color:'+(st.md==='u'?th.tx:'white')+';border-radius:99px;height:24px;padding:0 7px;cursor:pointer;font-size:10px;font-weight:700;',st.md==='u'?'UI':'K');` +
    `bmd.type='button';bmd.title='K=\\u30ad\\u30fc\\u9001\\u4fe1 / UI=\\u30c4\\u30fc\\u30eb\\u76f4\\u63a5\\u30af\\u30ea\\u30c3\\u30af';bindTap(bmd,function(){st.md=st.md==='k'?'u':'k';save();render();flashMsg(st.md==='u'?'UI\\u30af\\u30ea\\u30c3\\u30af\\u30e2\\u30fc\\u30c9':'\\u30ad\\u30fc\\u9001\\u4fe1\\u30e2\\u30fc\\u30c9');});` +
    `var bhp=mk('button','background:'+(st.pn==='help'?'white':'rgba(255,255,255,0.25)')+';border:none;color:'+(st.pn==='help'?th.tx:'white')+';border-radius:99px;width:24px;height:24px;cursor:pointer;font-size:11px;font-weight:700;padding:0;','?');` +
    `bhp.type='button';bindTap(bhp,function(){st.pn=st.pn==='help'?0:'help';render();});` +
    `var bed=mk('button','background:'+(st.ed?'white':'rgba(255,255,255,0.25)')+';border:none;color:'+(st.ed?th.tx:'white')+';border-radius:99px;height:24px;padding:0 7px;cursor:pointer;font-size:10px;font-weight:700;',st.ed?'\\u5b8c\\u4e86':'\\u7de8\\u96c6');` +
    `bed.type='button';bindTap(bed,function(){st.ed=st.ed?0:1;st.sh=null;st.dIdx=null;if(!st.ed&&(st.pn==='cell'||st.pn==='share'))st.pn=0;render();});` +
    `var bm=mk('button','background:rgba(255,255,255,0.25);border:none;color:white;border-radius:99px;width:24px;height:24px;cursor:pointer;font-weight:700;padding:0;','\\uff0d');` +
    `bm.type='button';bindTap(bm,function(){st.min=st.min?0:1;render();});` +
    `var bc=mk('button','background:rgba(255,255,255,0.25);border:none;color:white;border-radius:99px;width:24px;height:24px;cursor:pointer;font-weight:700;padding:0;','\\u00d7');` +
    `bc.type='button';bindTap(bc,function(){stopHold();if(iv)clearInterval(iv);if(biv)clearInterval(biv);W.removeEventListener('blur',stopHold);d.remove();});` +
    `hr.appendChild(bmd);hr.appendChild(bhp);hr.appendChild(bed);hr.appendChild(bm);hr.appendChild(bc);hd.appendChild(hl);hd.appendChild(hr);d.appendChild(hd);` +
    `var dr=null;` +
    `hd.onpointerdown=function(e){if(e.target.closest&&e.target.closest('button,span'))return;e.stopPropagation();try{hd.setPointerCapture(e.pointerId);}catch(x){}dr={sx:e.clientX,sy:e.clientY,ox:st.x,oy:st.y};};` +
    `hd.onpointermove=function(e){if(!dr)return;st.x=Math.max(0,Math.min(W.innerWidth-120,dr.ox+e.clientX-dr.sx));st.y=Math.max(0,Math.min(W.innerHeight-48,dr.oy+e.clientY-dr.sy));d.style.left=st.x+'px';d.style.top=st.y+'px';};` +
    `hd.onpointerup=function(){if(dr){dr=null;save();}};hd.onpointercancel=function(){dr=null;};` +
    `if(!st.min){` +
    `if(st.ed){` +
    `var eb=mk('div','display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;padding:5px 8px;background:'+th.tn+';border-bottom:1px solid '+th.bd+';font-size:10.5px;');` +
    `function tryRC(nr,nc){var pr=compRes(nr,nc);if(pr.drp>0){st.sh=pr;render();return;}st.r=pr.r;st.c=pr.c;st.s=pr.s;st.scCol=pr.scCol;st.sr=pr.sr;st.sh=null;save();render();}` +
    `var g1=mk('div','display:flex;align-items:center;gap:3px;');` +
    `g1.appendChild(mk('span','font-weight:600;color:'+th.tx+';','\\u884c'));g1.appendChild(smBtn('-',function(){tryRC(st.r-1,st.c);}));g1.appendChild(mk('span','min-width:12px;text-align:center;',String(st.r)));g1.appendChild(smBtn('+',function(){tryRC(st.r+1,st.c);}));` +
    `g1.appendChild(mk('span','font-weight:600;color:'+th.tx+';margin-left:3px;','\\u5217'));g1.appendChild(smBtn('-',function(){tryRC(st.r,st.c-1);}));g1.appendChild(mk('span','min-width:12px;text-align:center;',String(st.c)));g1.appendChild(smBtn('+',function(){tryRC(st.r,st.c+1);}));` +
    `eb.appendChild(g1);` +
    `var g2=mk('div','display:flex;align-items:center;gap:3px;');` +
    `g2.appendChild(smBtn('-',function(){st.sc=Math.max(65,st.sc-5);save();render();}));g2.appendChild(mk('span','min-width:30px;text-align:center;font-variant-numeric:tabular-nums;',st.sc+P));g2.appendChild(smBtn('+',function(){st.sc=Math.min(160,st.sc+5);save();render();}));` +
    `g2.appendChild(smBtn('\\u5171\\u6709',function(){st.m1Msg='';st.pn=st.pn==='share'?0:'share';render();},th.b,'white',th.b));` +
    `g2.appendChild(smBtn('\\u521d\\u671f\\u5316',function(){st.r=DEF.r;st.c=DEF.c;st.s=cl(DEF.s);st.scCol=DEF.sc;st.sr=DEF.sr;st.sc=DEF.z;st.sh=null;save();render();}));` +
    `eb.appendChild(g2);d.appendChild(eb);` +
    `if(st.sh){var cb=mk('div','display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;background:rgb(254,243,199);border-bottom:1px solid rgb(252,211,77);font-size:10.5px;color:rgb(146,64,14);');cb.appendChild(mk('span','',st.sh.drp+'\\u500b\\u306e\\u30dc\\u30bf\\u30f3\\u304c\\u6d88\\u3048\\u307e\\u3059\\u3002\\u7e2e\\u5c0f\\u3057\\u307e\\u3059\\u304b?'));var cbr=mk('div','display:flex;gap:4px;');cbr.appendChild(smBtn('OK',function(){st.r=st.sh.r;st.c=st.sh.c;st.s=st.sh.s;st.scCol=st.sh.scCol;st.sr=st.sh.sr;st.sh=null;save();render();},'rgb(217,119,6)','white','rgb(217,119,6)'));cbr.appendChild(smBtn('\\u4e2d\\u6b62',function(){st.sh=null;render();}));cb.appendChild(cbr);d.appendChild(cb);}` +
    `}` +
    `var tc=st.c+1,rh=Math.max(46,Math.round(64*sf)),csc=Math.max(0,Math.min(st.c,st.scCol)),sp=Math.min(2,st.r),csr=Math.max(0,Math.min(st.r-sp,st.sr));` +
    `var gr=mk('div','padding:10px;display:grid;gap:8px;grid-template-columns:repeat('+tc+',minmax(0,1fr));grid-template-rows:repeat('+st.r+',minmax('+rh+'px,1fr));background:white;position:relative;border-radius:0 0 14px 14px;');` +
    `for(var r=0;r<st.r;r++){for(var c=0;c<st.c;c++){` +
    `var idx=r*st.c+c,gc=c>=csc?c+1:c,sl=st.s[idx];` +
    `if(sl||st.ed){` +
    `var kb=mk('button','grid-row:'+(r+1)+';grid-column:'+(gc+1)+';border:1.5px '+(st.ed?'dashed':'solid')+' '+(st.dIdx===idx?th.b:th.bd)+';background:'+(st.dIdx===idx?th.tn:(sl?'white':'rgb(248,250,252)'))+';border-radius:12px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;line-height:1.2;');` +
    `kb.type='button';` +
    `if(sl){kb.appendChild(mk('span','font-size:'+Math.max(11,Math.round(13*sf))+'px;font-weight:600;color:rgb(31,41,55);',sl[1]));kb.appendChild(mk('span','font-size:'+Math.max(9,Math.round(11*sf))+'px;color:rgb(107,114,128);margin-top:2px;',sl[2]));}` +
    `else{kb.appendChild(mk('span','font-size:16px;color:rgb(148,163,184);','\\uff0b'));}` +
    `(function(btn,i,it){` +
    `if(st.ed){btn.setAttribute('data-i',i);btn.style.touchAction='none';btn.style.userSelect='none';var p0=null;var sw=function(a,b){var tmp=st.s[a];st.s[a]=st.s[b];st.s[b]=tmp;st.dIdx=null;save();render();flashMsg('\\u5165\\u308c\\u66ff\\u3048\\u307e\\u3057\\u305f');};var tap=function(){if(st.dIdx===null){st.dIdx=i;render();flashMsg('\\u79fb\\u52d5\\u5148\\u3092\\u30bf\\u30c3\\u30d7');}else if(st.dIdx===i){st.dIdx=null;st.sel=i;st.pn='cell';render();}else sw(st.dIdx,i);};btn.addEventListener('touchstart',function(e){e.preventDefault();},{passive:false});btn.onmousedown=function(e){e.preventDefault();};btn.onpointerdown=function(e){if(e.button>0)return;e.stopPropagation();p0=[e.clientX,e.clientY];try{btn.setPointerCapture(e.pointerId);}catch(x){}};btn.onpointercancel=function(){p0=null;};btn.onpointerup=function(e){if(!p0)return;e.stopPropagation();var far=Math.abs(e.clientX-p0[0])>12||Math.abs(e.clientY-p0[1])>12;p0=null;if(!far){tap();return;}var t=D.elementFromPoint(e.clientX,e.clientY),c=t&&t.closest?t.closest('[data-i]'):null;if(c&&d.contains(c)){var to=+c.getAttribute('data-i');if(to!==i)sw(i,to);}};btn.onclick=function(e){e.stopPropagation();if(e.detail===0)tap();};}` +
    `else{btn.style.touchAction='none';var go=function(){if(it)send(it[2],it[3],it[1]);btn.style.background=th.tn;setTimeout(function(){btn.style.background='white';},150);};btn.onmousedown=function(e){e.preventDefault();};btn.onpointerdown=function(e){if(e.button>0)return;e.stopPropagation();go();};btn.onclick=function(e){e.stopPropagation();if(e.detail===0)go();};}` +
    `})(kb,idx,sl);` +
    `gr.appendChild(kb);` +
    `}else{` +
    `gr.appendChild(mk('div','grid-row:'+(r+1)+';grid-column:'+(gc+1)+';background:rgb(243,244,246);border-radius:12px;'));` +
    `}}}` +
    `var sz=mk('div','grid-row:'+(csr+1)+' / span '+sp+';grid-column:'+(csc+1)+';border:1.5px solid '+th.bd+';border-radius:12px;overflow:hidden;display:flex;flex-direction:column;background:white;');` +
    `var su=mk('button','flex:1;border:none;background:white;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px;font-size:12px;font-weight:700;color:rgb(55,65,81);','\\u25b2 \\u30b5\\u30a4\\u30ba');` +
    `su.type='button';su.title='\\u9577\\u62bc\\u3057\\u3067\\u3086\\u3063\\u304f\\u308a\\u592a\\u304f';bindHold(su,function(){applySz(1);});` +
    `bsEl=mk('button','border:none;border-top:1px solid rgb(226,232,240);border-bottom:1px solid rgb(226,232,240);background:rgb(248,250,252);cursor:pointer;font-size:13px;font-weight:700;color:'+th.tx+';font-variant-numeric:tabular-nums;padding:5px 2px;',st.bs===null?'--':st.bs+'px');` +
    `bsEl.type='button';bsEl.title='\\u30bf\\u30c3\\u30d7\\u3067\\u521d\\u671f\\u5024\\u5165\\u529b / Magma\\u9023\\u52d5';` +
    `bindTap(bsEl,function(){st.pn=st.pn==='size'?0:'size';render();});` +
    `var sd=mk('button','height:'+Math.max(34,Math.round(42*sf))+'px;border:none;background:'+th.tn+';color:rgb(55,65,81);font-weight:700;cursor:pointer;font-size:13px;','\\u25bc');` +
    `sd.type='button';sd.title='\\u9577\\u62bc\\u3057\\u3067\\u3086\\u3063\\u304f\\u308a\\u7d30\\u304f';bindHold(sd,function(){applySz(-1);});` +
    `sz.appendChild(su);sz.appendChild(bsEl);sz.appendChild(sd);gr.appendChild(sz);` +
    `var gp=mk('div','position:absolute;right:3px;bottom:3px;width:14px;height:14px;cursor:nwse-resize;touch-action:none;color:rgb(148,163,184);font-size:11px;line-height:14px;text-align:right;','\\u25e2');` +
    `gp.title='\\u30c9\\u30e9\\u30c3\\u30b0\\u3067\\u5927\\u304d\\u3055\\u5909\\u66f4';` +
    `var rz=null;` +
    `gp.onpointerdown=function(e){e.stopPropagation();try{gp.setPointerCapture(e.pointerId);}catch(x){}rz={sx:e.clientX,sy:e.clientY,sc:st.sc};};` +
    `gp.onpointermove=function(e){if(!rz)return;var dl=((e.clientX-rz.sx)+(e.clientY-rz.sy))*0.35;st.sc=Math.max(65,Math.min(160,Math.round(rz.sc+dl)));d.style.width=Math.round(bw*(st.sc/100))+'px';};` +
    `gp.onpointerup=function(){if(rz){rz=null;save();render();}};gp.onpointercancel=function(){rz=null;};` +
    `gr.appendChild(gp);d.appendChild(gr);` +
    `msgEl=mk('div','position:absolute;left:0;right:0;bottom:-18px;font-size:10px;color:'+th.tx+';text-align:center;pointer-events:none;opacity:0;transition:opacity 0.2s;background:rgba(255,255,255,0.92);border-radius:8px;padding:1px 6px;width:fit-content;margin:0 auto;box-shadow:0 2px 6px rgba(15,23,42,0.12);','');` +
    `d.appendChild(msgEl);` +
    `}` +
    `if(st.pn){` +
    `var isH=st.pn==='help',pw=isH?320:268,dockL=st.x>W.innerWidth*0.52;` +
    `var pop=mk('div','position:absolute;top:0;'+(dockL?'right:'+(dw+8)+'px;':'left:'+(dw+8)+'px;')+'width:'+pw+'px;max-width:92vw;border-radius:14px;padding:12px;box-shadow:0 12px 30px rgba(15,23,42,0.28);background:'+(isH?'rgb(15,23,42)':'white')+';border:1.5px solid '+(isH?'rgb(51,65,85)':th.bd)+';z-index:2;');` +
    `if(st.pn==='timer')pop.appendChild(buildTimerPop(th));` +
    `else if(st.pn==='cell')pop.appendChild(buildCellPop(th));` +
    `else if(st.pn==='share')pop.appendChild(buildSharePop(th));` +
    `else if(st.pn==='size')pop.appendChild(buildSizePop(th));` +
    `else if(isH)pop.appendChild(buildHelpPop());` +
    `d.appendChild(pop);` +
    `}}` +
    `W.addEventListener('blur',stopHold);` +
    `iv=setInterval(function(){if(!D.getElementById(ID)){clearInterval(iv);return;}if(!st.run)return;if(st.tm==='w'){if(st.sec>1){st.sec--;}else if(st.sec===1){st.sec=0;st.run=0;if(!st.mut&&st.vol>0)chime(st.vol);flashMsg('\\u30bf\\u30a4\\u30de\\u30fc\\u7d42\\u4e86 (00:00)');}}else{st.sec++;}if(tEl)tEl.textContent='\\u23f1 '+fmt(st.sec);},1000);` +
    `biv=setInterval(function(){if(!D.getElementById(ID)){clearInterval(biv);stopHold();return;}syncSz(0);},800);` +
    `render();D.body.appendChild(d);syncSz(1);if(st.bs===null){st.pn='size';render();flashMsg('\\u521d\\u671f\\u30b5\\u30a4\\u30ba\\u3092\\u5165\\u529b\\u3057\\u3066\\u304f\\u3060\\u3055\\u3044');}else{flashMsg('\\u6a19\\u6e96\\u7248 \\u8d77\\u52d5OK');}` +
    `}catch(err){` +
    `try{console.error('[MagmaLH]',err);}catch(x){}` +
    `var eb=document.createElement('div');eb.style.cssText='position:fixed;top:12px;left:12px;z-index:2147483647;background:rgb(220,38,38);color:white;padding:8px 12px;border-radius:8px;font:600 12px sans-serif;';eb.textContent='Magma\\u5de6\\u624b\\u30c7\\u30d0\\u30a4\\u30b9 ERR: '+(err&&err.message?err.message:err);document.body.appendChild(eb);setTimeout(function(){eb.remove();},5000);` +
    `}})();`;

  return finalizeBookmarklet(code);
}

/**
 * Ultra-compact tablet/school-device bookmarklet (pure DOM API, ZERO innerHTML,
 * ZERO '#', ZERO '%', pure ASCII config literal) with full keyCode/which,
 * largest visible <canvas> targeting, focus protection, and real Magma brush size sync.
 */
export function buildCompactBookmarkletCode(config: DeviceConfig): string {
  return buildBookmarkletCode(config);
}

/**
 * 1-line ultra-short loader bookmarklet pointing to pad.js hosted on Cloudflare Workers/Pages.
 */
export function buildLoaderBookmarkletCode(baseUrl: string): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  return finalizeBookmarklet(
    `(function(){var s=document.createElement('script');s.src='${cleanBase}/pad.js?t='+Date.now();document.body.appendChild(s);})();`
  );
}

/**
 * Generates a pure plain-text offline distribution pack (SNS / Classroom / Drive / BOOTH)
 * for school tablets that block Cloudflare (*.workers.dev) or .html downloads.
 */
export function buildOfflineDistributionText(config: DeviceConfig): string {
  const shortSpell = buildCompactBookmarkletCode(config);
  const m1 = encodeM1(config);
  const shortcutLines = config.slots
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => `・${s.label} : ${s.keyHint}`)
    .join("\n");

  return [
    "【Magma 左手デバイス (v9) オフライン配布パック】",
    "※Cloudflare (*.workers.dev) に接続できない学タブでも使えるテキスト版です。",
    "",
    "■ 1. 短縮版ブックマークレット呪文（外部通信ゼロ）",
    "お気に入り（ブックマーク）の編集画面で URL 欄に下の1行を丸ごと貼り付けてください。",
    shortSpell,
    "",
    "■ 2. 現在のキー配置・ショートカット早見表",
    shortcutLines || "（空き配置）",
    "・ブラシ太く : ]",
    "・ブラシ細く : [",
    "※キーボード操作時は「半角英数（IMEオフ）」にしてください。",
    "",
    "■ 3. M1共有コード（設定の復元用）",
    m1,
    "",
    "■ 4. 呪文も禁止されている学タブの場合",
    "・同梱の index.html（外部通信ゼロ）を「ファイル」アプリやブラウザで直接開いて",
    "  「2画面用（学タブ）」ボタンを押すと、オフラインのままタイマー＋早見表が使えます。",
    "・.html も保存できない場合は、上の「2. ショートカット早見表」をメモ帳に控えてお使いください。",
    "・by Houdana✦",
  ].join("\n");
}

/**
 * Standalone pad.js file to upload alongside index.html to Cloudflare Workers & Pages.
 * Loaded dynamically by the 1-line loader bookmarklet above.
 */
export function buildExternalPadJs(
  config: DeviceConfig,
  helpUrl?: string
): string {
  const full = buildBookmarkletCode(config, helpUrl).replace(/^javascript:/, "");
  return `/* Magma Left-Hand Device (v9) - External Loader Script (pad.js)\n * Upload this file next to index.html and help.html on Cloudflare Workers & Pages.\n */\n${full}\n`;
}
