/* Dibujo de velas para las lecciones de fundamentales. */
var TECNICA=(function(){
'use strict';
var M=MOTOR.h;
var mez=M.mez;
var rr=M.rr;
var gr=M.gr;
var tx=M.tx;
var PI=Math.PI;
var INK='#131722';
var MUT='#5D6470';
var UP='#089981';
var DN='#F23645';
var AZ='#2962FF';
var F='Geist, system-ui, sans-serif';
var VW=1000;
var MINI=false;
function azar(s){s=(s>>>0)||1;return function(){s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function normal(r){var u=1-r(),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*PI*v)}
function serie(pts,sem,ruido){
  var K=40,r=azar(sem||7),n=pts[pts.length-1][0]+1,T=[pts[0][1]],cs=[],ps=pts.map(function(q){return q[1]}),e=.1*(ruido==null?.6:ruido)*Math.max(1,(Math.max.apply(0,ps)-Math.min.apply(0,ps))/9);
  for(var k=1;k<pts.length;k++){var a=pts[k-1],b=pts[k],m=(b[0]-a[0])*K,w=[0],s=0,lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]),v=1,j;
    for(j=1;j<=m;j++){if(j%K===1)v=.5+r()*r()*1.7;s+=normal(r)*e*v;w.push(s)}
    for(j=1;j<=m;j++){var f=j/m,p=a[1]+(b[1]-a[1])*f+(w[j]-w[m]*f);if(p>hi)p=hi-(p-hi)*.6;if(p<lo)p=lo+(lo-p)*.6;T.push(Math.min(hi,Math.max(lo,p)))}}
  for(var i=0;i<n;i++){var x=T.slice(Math.max(0,i*K-K/2),i*K+K/2+1);cs.push({o:x[0],h:Math.max.apply(0,x),l:Math.min.apply(0,x),c:x[x.length-1]})}
  return cs;
}
function paso5(x){var e=Math.pow(10,Math.floor(Math.log10(x))),f=x/e;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e}
function marco(cs,b,ext,v){
  if(!v){var lo=Infinity,hi=-Infinity;cs.forEach(function(q){lo=Math.min(lo,q.l);hi=Math.max(hi,q.h)});(ext||[]).forEach(function(q){lo=Math.min(lo,q);hi=Math.max(hi,q)});
    var pd=(hi-lo)*.07;v={x0:0,x1:cs.length-1+Math.round((b.mg||0)*cs.length),lo:lo-pd,hi:hi+pd+(MINI?0:(hi-lo)*.09)}}
  var paso=b.w/(v.x1-v.x0+1);
  return{cs:cs,b:b,v:v,lo:v.lo,hi:v.hi,st:paso5((v.hi-v.lo)/4.5),n:cs.length,paso:paso,bw:Math.max(1.4,Math.min(paso*.64,46)),x:function(i){return b.x+paso*(i-v.x0+.5)},y:function(p){return b.y+b.h*(1-(p-v.lo)/(v.hi-v.lo))}};
}
function px(c){var t=c.getTransform?c.getTransform():null;return t?Math.max(1,Math.abs(t.a)):1}
var TVLN='#E0E3EB';
var TVGR='#F0F2F5';
function escala(G){return G.b.ze||Math.max(9,Math.min(15,G.b.h*.038,(VW-G.b.x-G.b.w)*.24))}
function fmtP(v,st){return v.toLocaleString('es-AR',{minimumFractionDigits:st<1?1:0,maximumFractionDigits:st<1?1:0})}
var TFC={H1:AZ,M5:'#087F6B',M1:'#A86F00'};
function panel(c,b,z){if(MINI)return;if(b.suelto){c.strokeStyle=TVLN;c.lineWidth=1;c.beginPath();c.moveTo(b.x+b.w+.5,0);c.lineTo(b.x+b.w+.5,9999);c.stroke();return}
  var f=b.fr||{x:b.x-z*.8,y:b.y-z*.8,w:Math.min(VW-3,b.x+b.w+z*3.8)-b.x+z*.8,h:b.h+z*1.6};c.save();rr(c,f.x,f.y,f.w,f.h,8);c.fillStyle='#fff';c.fill();c.strokeStyle=TVLN;c.lineWidth=1;c.stroke();
  c.beginPath();c.moveTo(b.x+b.w+.5,f.y);c.lineTo(b.x+b.w+.5,f.y+f.h);if(b.pie){c.moveTo(f.x,b.pie);c.lineTo(f.x+f.w,b.pie)}c.stroke();
  if(b.tf){c.save();rr(c,f.x,f.y,f.w,f.h,8);c.clip();c.fillStyle=TFC[b.tf];c.fillRect(f.x,f.y,f.w,Math.max(3,z*.32));c.restore();
    var y=f.y+z*.95,h=z*1.75,x=f.x+z*.8;c.font='700 '+z*1.05+'px '+F;var w1=c.measureText(b.tf).width+z*1.1;c.font='600 '+z*.88+'px '+F;var t=b.rol,w2=c.measureText(t).width+z*1.2;
    rr(c,x,y,w1+w2,h,4);c.fillStyle=TFC[b.tf];c.fill();c.save();rr(c,x,y,w1+w2,h,4);c.clip();c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x,y,w1,h);c.restore();
    c.textBaseline='middle';tx(c,b.tf,x+w1/2,y+h*.53,z*1.05,'#fff','center',700);tx(c,t,x+w1+z*.6,y+h*.53,z*.88,'#fff','left',600);tx(c,'Ejemplo',x+w1+w2+z*.8,y+h*.53,z*.95,MUT,'left',500);c.textBaseline='alphabetic'}
  c.restore()}
function rejilla(c,G){if(MINI)return;
  var d=px(c),z=escala(G),v=G.v;panel(c,G.b,z);c.lineWidth=1/d;c.strokeStyle=TVGR;var ab=G.b.pie||G.b.y+G.b.h;
  var n=v.x1-v.x0+1,cada=G.b.cada||(n>60?10:n>30?5:n>14?3:1);for(var i=G.b.cada?G.b.pri:cada-1;i<=v.x1+.01;i+=cada){if(i<v.x0)continue;var x=Math.round(G.x(i)*d)/d+.5/d;c.beginPath();c.moveTo(x,G.b.y);c.lineTo(x,ab);c.stroke()}
  for(var p=Math.ceil(G.lo/G.st)*G.st;p<=G.hi+1e-9;p+=G.st){var y=Math.round(G.y(p)*d)/d+.5/d;if(y<G.b.y-1||y>ab-z*.7)continue;c.beginPath();c.moveTo(G.b.x-(G.b.fr?G.b.x-G.b.fr.x:0),y);c.lineTo(G.b.x+G.b.w,y);c.stroke();
    c.font='400 '+z+'px '+F;c.textAlign='left';c.fillStyle=INK;c.fillText(fmtP(p,G.st),G.b.x+G.b.w+z*.6,y+z*.36)}
}
function dibVela(c,cx,bw,yo,yh,yl,yc,gr){
  var d=px(c),lw=Math.max(1,Math.round((gr||(bw>30?2:bw>9?1.5:1))*d))/d,w=Math.max(3/d,Math.round(bw*d)/d),x0=Math.round((cx-w/2)*d)/d,xm=Math.round((x0+w/2-lw/2)*d)/d,q=function(v){return Math.round(v*d)/d},a=q(Math.min(yo,yc)),b=Math.max(a+lw,q(Math.max(yo,yc)));
  c.fillStyle=INK;c.fillRect(xm,q(yh),lw,Math.max(0,a-q(yh)));c.fillRect(xm,b,lw,Math.max(0,q(yl)-b));c.fillRect(x0,a,w,b-a);
  if(yc<=yo&&w>2*lw&&b-a>2*lw){c.fillStyle='#fff';c.fillRect(x0+lw,a+lw,w-2*lw,b-a-2*lw)}
}
function velas(c,G,hasta,op){
  op=op||{};var n=Math.min(G.cs.length,hasta),d=px(c),ult=null,v0=G.v.x0-1,v1=G.v.x1+1,vol=G.b.vol,mx=0;
  c.save();c.beginPath();c.rect(G.b.fr&&!MINI?G.b.fr.x+1:G.b.x-1,0,G.b.w+(G.b.fr&&!MINI?G.b.x-G.b.fr.x-1:2),9999);c.clip();
  if(vol)for(var k=Math.max(0,Math.floor(v0));k<=Math.min(G.cs.length-1,v1);k++)mx=Math.max(mx,G.cs[k].v||0);
  for(var i=Math.max(0,Math.floor(v0));i<Math.ceil(n);i++){
    var v=G.cs[i],f=Math.min(1,n-i),cc=mez(v.o,v.c,f),hh=Math.max(v.o,cc,mez(v.o,v.h,f)),ll=Math.min(v.o,cc,mez(v.o,v.l,f));
    if(i<=v1){c.globalAlpha=op.al?op.al(i):1;if(vol&&mx){var hv=vol*(v.v||0)/mx*f;c.fillStyle=cc>=v.o?'rgba(120,123,134,.15)':'rgba(19,23,34,.17)';c.fillRect(G.x(i)-G.bw/2,G.b.pie-hv,G.bw,hv)}
      dibVela(c,G.x(i),G.bw,G.y(v.o),G.y(hh),G.y(ll),G.y(cc))}
    ult={x:G.x(i),c:cc,col:cc>=v.o?UP:DN};
  }
  c.restore();
  if(ult&&!MINI&&op.etiqueta!==false){var z=escala(G),y=Math.round(G.y(ult.c)*d)/d,t=fmtP(ult.c,G.st<5?.1:1),x=G.b.x+G.b.w+2,w=Math.min(VW-3-x,(G.b.fr?G.b.fr.x+G.b.fr.w:x+z*3.8)-x-2);
    c.save();c.strokeStyle=ult.col;c.globalAlpha=.5;c.lineWidth=1;c.setLineDash([1.5,4]);c.beginPath();c.moveTo(Math.min(x,ult.x+G.bw),y+.5);c.lineTo(x,y+.5);c.stroke();c.restore();
    if(w>z*1.5){for(var gp=Math.ceil(G.lo/G.st)*G.st;gp<=G.hi+1e-9;gp+=G.st)if(Math.abs(G.y(gp)-y)<z*1.5){c.fillStyle='#fff';c.fillRect(x,G.y(gp)-z*.7,(G.b.fr?G.b.fr.x+G.b.fr.w-1:VW)-x,z*1.4)}
    rr(c,x,y-z*.85,w,z*1.7,2);c.fillStyle=ult.col;c.fill();tx(c,t,x+z*.45,y+z*.36,z,'#fff','left',600,w-z*.6)}}
}
function tv(c,W,b,cs,hasta,ext){VW=W;MINI=false;var G=marco(cs,b,ext);rejilla(c,G);velas(c,G,hasta);return G}

return{tv:tv,serie:serie,azar:azar};
})();
