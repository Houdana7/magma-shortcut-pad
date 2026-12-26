// Tiny QR (v1-5, level L) for the Magma pad. ES5; must not contain the percent or hash signs.
export const PAD_QR_JS = String.raw`
function qrMul(a,b){var r=0;for(var i=7;i>=0;i--){r=(r<<1)^((r>>>7)*285);r^=((b>>>i)&1)*a;}return r;}
function qrMake(s){var DC=[19,34,55,80,108],EC=[7,10,15,20,26],v=0;while(v<5&&s.length>DC[v]-2)v++;if(v>4)return null;
var bits=[];function put(x,l){for(var i=l-1;i>=0;i--)bits.push((x>>>i)&1);}
put(4,4);put(s.length,8);for(var i=0;i<s.length;i++)put(s.charCodeAt(i),8);put(0,4);
var data=[];for(i=0;i<bits.length;i+=8){var y=0;for(var k=0;k<8;k++)y=y*2+(bits[i+k]||0);data.push(y);}
for(var pad=236;data.length<DC[v];pad^=253)data.push(pad);
var e=EC[v],div=[],root=1;for(i=0;i<e;i++)div.push(i==e-1?1:0);
for(i=0;i<e;i++){for(k=0;k<e;k++){div[k]=qrMul(div[k],root);if(k+1<e)div[k]^=div[k+1];}root=qrMul(root,2);}
var rem=div.map(function(){return 0;});data.forEach(function(b){var f=b^rem.shift();rem.push(0);div.forEach(function(c,j){rem[j]^=qrMul(c,f);});});
var all=data.concat(rem),n=21+4*v,m=[],fn=[];for(i=0;i<n;i++){m.push(new Array(n).fill(0));fn.push(new Array(n).fill(0));}
function set(x,y,d){if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=d?1:0;fn[y][x]=1;}}
for(i=0;i<n;i++){set(6,i,!(i&1));set(i,6,!(i&1));}
function box(cx,cy,r,a,b){for(var dy=-r;dy<=r;dy++)for(var dx=-r;dx<=r;dx++){var q=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,q!=a&&q!=b);}}
box(3,3,4,2,4);box(n-4,3,4,2,4);box(3,n-4,4,2,4);if(v>0)box(n-7,n-7,2,1,1);
function fb(i){return (30660>>>i)&1;}
for(i=0;i<6;i++)set(8,i,fb(i));set(8,7,fb(6));set(8,8,fb(7));set(7,8,fb(8));for(i=9;i<15;i++)set(14-i,8,fb(i));
for(i=0;i<8;i++)set(n-1-i,8,fb(i));for(i=8;i<15;i++)set(8,n-15+i,fb(i));set(8,n-8,1);
var p=0;for(var rt=n-1;rt>=1;rt-=2){if(rt==6)rt=5;for(var vt=0;vt<n;vt++)for(var j=0;j<2;j++){var x=rt-j,yy=((rt+1)&2)==0?n-1-vt:vt;if(fn[yy][x])continue;var bit=p<all.length*8?(all[p>>>3]>>>(7-(p&7)))&1:0;p++;m[yy][x]=bit^(((x+yy)&1)==0?1:0);}}
return m;}
function qrSave(code){var m=qrMake(code);if(!m)return false;var c=D.createElement('canvas');c.width=c.height=(m.length+8)*8;var g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='black';
m.forEach(function(r,y){r.forEach(function(q,x){if(q)g.fillRect((x+4)*8,(y+4)*8,8,8);});});
c.toBlob(function(b){var a=D.createElement('a');a.href=URL.createObjectURL(new Blob([b,code],{type:'image/png'}));a.download='magma-settings-qr.png';D.body.appendChild(a);a.click();a.remove();});return true;}
function qrLoad(file,done){var rd=new FileReader();rd.onload=function(){var a=String(rd.result).match(/M1:[A-Za-z0-9_-]+/g);if(a){done(a[a.length-1]);return;}
if(!W.BarcodeDetector){done('');return;}createImageBitmap(file).then(function(i){return new W.BarcodeDetector({formats:['qr_code']}).detect(i);}).then(function(r){done(r[0]?r[0].rawValue:'');}).catch(function(){done('');});};rd.readAsText(file);}
`.split('\n').join('');
