// Finger/pen drag for HTML5 draggable elements. ES5; no percent or hash signs.
export const TOUCH_DRAG_JS = String.raw`
function touchDrag(root){var cs=document.createElement('style');cs.textContent='[draggable=true]{touch-action:none;-webkit-user-select:none;user-select:none}';(root.body||root).appendChild(cs);root.addEventListener('touchstart',function(e){var t=e.target,src=t&&t.closest?t.closest('[draggable=true]'):null;if(!src||e.touches.length>1)return;
var x=e.touches[0].clientX,y=e.touches[0].clientY,on=false;src.style.touchAction='none';
function fire(el,n){if(el)el.dispatchEvent(new Event(n,{bubbles:true,cancelable:true}));}
function move(v){var p=v.touches[0];if(!on&&Math.abs(p.clientX-x)<12&&Math.abs(p.clientY-y)<12)return;v.preventDefault();if(!on){on=true;fire(src,'dragstart');src.style.opacity='0.5';}fire(document.elementFromPoint(p.clientX,p.clientY),'dragover');}
function end(v){src.removeEventListener('touchmove',move);src.removeEventListener('touchend',end);src.removeEventListener('touchcancel',end);if(!on)return;v.preventDefault();src.style.opacity='';if(v.type==='touchend'){var p=v.changedTouches[0];fire(document.elementFromPoint(p.clientX,p.clientY),'drop');}fire(src,'dragend');}
src.addEventListener('touchmove',move,{passive:false});src.addEventListener('touchend',end);src.addEventListener('touchcancel',end);},{passive:true});}
`.split('\n').join('');
