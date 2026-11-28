/* Videos explicativos de Fondeo: escenas animadas en canvas con narración (voz de IA, Piper).
   Cada escena: texto narrado + función que dibuja con el progreso p (0 a 1). */
(function(){
'use strict';
const W=960,H=540,X0=96,X1=W-48,Y0=112,Y1=H-96;
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C=()=>({bg:css('--bg')||'#131722',panel:css('--panel')||'#1E222D',line:css('--line')||'#2A2E39',ink:css('--ink-fuerte')||'#F0F3FA',txt:css('--ink')||'#D1D4DC',muted:css('--muted')||'#868993',
  azul:css('--azul')||'#2962FF',up:css('--up')||'#26A69A',down:css('--down')||'#EF5350',naranja:css('--imp2')||'#FF9800',rojo:css('--imp3')||'#F23645'});
const F='Geist,ui-sans-serif,system-ui,sans-serif',M='"Geist Mono",ui-monospace,Menlo,monospace';
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),tr=(p,a,b)=>cl((p-a)/(b-a),0,1);
let FS=1;
const usd=v=>Math.round(v).toLocaleString('es-AR');
/* ---------- primitivas ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function etiqueta(c,s,x,y,col,al='left',a=1){if(a<=0)return;c.save();c.globalAlpha*=a;c.font='600 '+Math.round(17*FS)+'px '+F;const w=c.measureText(s).width+20*FS,h=30*FS,x0=al==='right'?x-w:al==='center'?x-w/2:x;
  rr(c,x0,y-h/2,w,h,6);c.fillStyle=(css('--bg')||'#131722');c.fill();c.fillStyle=col;c.globalAlpha*=.16;c.fill();c.globalAlpha/=.16;c.strokeStyle=col;c.lineWidth=1.2;c.stroke();c.fillStyle=col;c.textBaseline='middle';c.fillText(s,x0+10*FS,y+1);c.restore();}
function texto(c,s,x,y,{t=22,col,peso=600,al='left',a=1,fam=F}={}){if(a<=0)return;c.save();c.globalAlpha*=a;c.font=peso+' '+Math.round(t*Math.min(FS,1.6))+'px '+fam;c.fillStyle=col;c.textAlign=al;c.textBaseline='middle';c.fillText(s,x,y);c.restore();}
function escala(min,max){return v=>Y1-(v-min)/(max-min)*(Y1-Y0);}
function ejes(c,K,ys,fmt,min,max){const y=escala(min,max);c.save();c.font='500 '+Math.round(14*FS)+'px '+M;c.fillStyle=K.muted;c.textAlign='right';c.textBaseline='middle';
  for(const v of ys){c.strokeStyle=K.line;c.lineWidth=1;c.beginPath();c.moveTo(X0,y(v));c.lineTo(X1,y(v));c.stroke();c.fillText(fmt(v),X0-12,y(v));}c.restore();return y;}
function camino(c,xs,ys,hasta,col,g=3){const n=Math.max(1,Math.floor(hasta*(xs.length-1)));c.save();c.strokeStyle=col;c.lineWidth=g;c.lineJoin='round';c.lineCap='round';c.beginPath();
  for(let i=0;i<=n;i++){i?c.lineTo(xs[i],ys[i]):c.moveTo(xs[i],ys[i]);}const f=hasta*(xs.length-1)-n;if(n<xs.length-1&&f>0)c.lineTo(xs[n]+(xs[n+1]-xs[n])*f,ys[n]+(ys[n+1]-ys[n])*f);c.stroke();c.restore();return n;}
function linea(c,y,col,{x0=X0,x1=X1,dash=[],g=2.5,a=1}={}){if(a<=0)return;c.save();c.globalAlpha*=a;c.strokeStyle=col;c.lineWidth=g;c.setLineDash(dash);c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();c.restore();}
function punto(c,x,y,col,r=6){c.save();c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.restore();}
function cruz(c,x,y,col,a=1){if(a<=0)return;c.save();c.globalAlpha*=a;c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.arc(x,y,16,0,7);c.stroke();c.beginPath();c.moveTo(x-7,y-7);c.lineTo(x+7,y+7);c.moveTo(x+7,y-7);c.lineTo(x-7,y+7);c.stroke();c.restore();}

/* ---------- el día de trading del ejemplo (igual que el simulador) ---------- */
const P=[50000,50150,50320,50260,50480,50700,50640,50900,51120,51050,51300,51560,51480,51700,51900,51820,52050,52240,52400,52300,52100,51950,51800,51700,51620,51500,51450,51380,51300,51350,51280,51200,51250,51180,51220,51160,51200,51240,51200,51180,51210,51190,51200,51230,51210,51190,51200,51200,51200,
  51050,50900,50980,50760,50600,50700,50480,50300,50420,50200,50050,50150,49900,49800,49920,49700,49600,49680,49450,49300,49150,49300,49380];
const CIERRE=48,XS=P.map((_,i)=>X0+i/(P.length-1)*(X1-X0));
function pisos(tipo){const out=[];let pico=50000,mc=50000;for(let i=0;i<P.length;i++){let f;if(tipo==='fijo')f=48000;else if(tipo==='intra'){pico=Math.max(pico,P[i]);f=Math.min(50100,pico-2000);}else{f=Math.min(50100,mc-2000);if(i===CIERRE)mc=Math.max(mc,P[i]);}out.push(f);}return out;}
function escenaDD(tipo,{congelar=false}={}){return(c,K,p)=>{
  const y=ejes(c,K,[48000,49000,50000,51000,52000],v=>usd(v/1000)+'K',47600,52800),ys=P.map(y),f=pisos(tipo),fy=f.map(y);
  const hasta=ease(tr(p,.05,.85)),n=Math.floor(hasta*(P.length-1));const rota=P.findIndex((v,i)=>v<=f[i]),fin=rota>=0?rota:P.length-1;
  c.save();c.setLineDash([5,6]);c.strokeStyle=K.muted;c.lineWidth=1;c.beginPath();c.moveTo(XS[CIERRE],Y0-10);c.lineTo(XS[CIERRE],Y1);c.stroke();c.restore();
  texto(c,'Cierre del día 1',XS[CIERRE]-10,Y1+28,{t:15,col:K.muted,peso:500,al:'right'});texto(c,'Día 2',XS[CIERRE]+10,Y1+28,{t:15,col:K.muted,peso:500});
  camino(c,XS,fy,Math.min(hasta,fin/(P.length-1)),K.rojo,3);
  camino(c,XS,ys,Math.min(hasta,fin/(P.length-1)),K.ink,3);
  const i=Math.min(n,fin);punto(c,XS[i],ys[i],K.ink,5);
  const perdida=rota>=0&&n>=rota;
  if(!perdida)etiqueta(c,'Piso '+usd(f[i]),X0+12,fy[i]+(fy[i]+40>Y1?-24:26),K.rojo,'left');
  if(congelar){const k=f.findIndex(v=>v>=50100);if(k>=0&&n>=k)etiqueta(c,'El piso se congela en 50.100',XS[k],fy[k]+28,K.naranja,'left',tr(p,.35,.5));}
  if(perdida){cruz(c,XS[rota],ys[rota],K.rojo,tr(p,.86,.95));etiqueta(c,'Cuenta perdida: tocó el piso de '+usd(f[rota]),XS[rota]+20,ys[rota]-56,K.rojo,'right',tr(p,.88,.98));}
  if(rota<0&&hasta>.98)etiqueta(c,'Sigue viva: el piso quedó en 48.000',XS[P.length-1],ys[P.length-1]-56,K.up,'right',tr(p,.88,.98));
};}
/* ---------- escenas ---------- */
const V=[
{id:'dd',n:'Drawdown: los tres pisos',dur:'0:52',esc:[
 ['El drawdown es cuánto podés perder en total antes de perder la cuenta. En una cuenta de 50.000 dólares suele ser de 2.000.',(c,K,p)=>{
   const y=ejes(c,K,[48000,49000,50000,51000,52000],v=>usd(v/1000)+'K',47600,52800);
   linea(c,y(50000),K.ink,{g:3,x1:X0+(X1-X0)*ease(tr(p,0,.3))});linea(c,y(48000),K.rojo,{g:3,x1:X0+(X1-X0)*ease(tr(p,.25,.55))});
   const a=tr(p,.5,.7);if(a>0){c.save();c.globalAlpha=a;c.fillStyle=K.rojo;c.globalAlpha*=.1;c.fillRect(X0,y(50000),X1-X0,y(48000)-y(50000));c.restore();}
   etiqueta(c,'Tu saldo: 50.000',X0+16,y(50000)-24,K.ink,'left',tr(p,.15,.3));etiqueta(c,'Piso: 48.000',X0+16,y(48000)+24,K.rojo,'left',tr(p,.4,.55));
   texto(c,'2.000 USD de margen',(X0+X1)/2,(y(50000)+y(48000))/2,{t:26,col:K.ink,al:'center',a:tr(p,.6,.8)});}],
 ['Con un drawdown fijo, el piso no se mueve nunca. Ganes lo que ganes, queda en 48.000.',escenaDD('fijo')],
 ['Con trailing al cierre, el piso sube con tu mejor saldo de cierre. Si cerrás el día en 51.200, el piso pasa a 49.200.',escenaDD('eod')],
 ['Con trailing intradía, el piso sube con tu mejor momento, aunque no hayas cerrado. Una ganancia que se da vuelta igual te sube el piso.',escenaDD('intra')],
 ['Muchas firmas congelan el piso cuando llega al saldo inicial más 100 dólares. Desde ahí, deja de subir.',escenaDD('intra',{congelar:true})],
 ['Antes de comprar, preguntá siempre: ¿es fijo, al cierre o intradía? Esa respuesta cambia cómo tenés que operar.',(c,K,p)=>{
   const t=[['Fijo','El piso no se mueve',K.up],['Al cierre','Sube con tu mejor cierre',K.naranja],['Intradía','Sube con tu mejor momento',K.rojo]];
   t.forEach((x,i)=>{const a=tr(p,.1+i*.18,.3+i*.18),cx=W/2+(i-1)*290;c.save();c.globalAlpha=a;rr(c,cx-130,H/2-80,260,160,14);c.fillStyle=K.panel;c.fill();c.strokeStyle=x[2];c.lineWidth=2;c.stroke();c.restore();
     texto(c,x[0],cx,H/2-24,{t:30,col:x[2],al:'center',a,peso:700});texto(c,x[1],cx,H/2+28,{t:18,col:K.txt,al:'center',a,peso:500});});}]]},

{id:'diaria',n:'Pérdida diaria: pausa o funde',dur:'0:40',esc:[
 ['Además del drawdown total, muchas firmas ponen un límite de pérdida por día. Por ejemplo, 1.000 dólares.',(c,K,p)=>diaEsc(c,K,p,{lim:true})],
 ['Algunas solo pausan: si llegás al límite, cierran tus posiciones y no podés operar hasta el día siguiente. La cuenta sigue viva.',(c,K,p)=>diaEsc(c,K,p,{lim:true,cae:true,final:'pausa'})],
 ['Otras la funden: tocar el límite diario es perder la cuenta, igual que el drawdown total.',(c,K,p)=>diaEsc(c,K,p,{lim:true,cae:true,final:'funde'})],
 ['Fijate si se mide con saldo o con equity. Con equity, una posición abierta en contra ya cuenta para el límite, aunque no la hayas cerrado.',(c,K,p)=>{
   const cx=W/2,y0=H/2-30,a=ease(tr(p,.05,.6));texto(c,'Saldo',cx-200,y0-90,{t:22,col:K.muted,al:'center'});texto(c,'Equity',cx+200,y0-90,{t:22,col:K.muted,al:'center'});
   [[-200,50000],[200,50000-800*a]].forEach(([dx,v],i)=>{rr(c,cx+dx-130,y0-50,260,110,12);c.fillStyle=K.panel;c.fill();c.strokeStyle=i&&a>.6?K.rojo:K.line;c.lineWidth=2;c.stroke();
     texto(c,usd(v),cx+dx,y0,{t:38,col:i&&a>.6?K.rojo:K.ink,al:'center',fam:M,peso:600});});
   texto(c,'Con una posición abierta perdiendo 800',cx+200,y0+100,{t:17,col:K.muted,al:'center',a:tr(p,.3,.5)});
   texto(c,'El saldo todavía no lo muestra, pero el equity ya cuenta',cx,H-120,{t:24,col:K.ink,al:'center',a:tr(p,.6,.8)});}],
 ['Regla de oro: poné tu propio corte diario en la mitad del de la firma. Así un mal día nunca te deja al borde.',(c,K,p)=>diaEsc(c,K,p,{lim:true,propio:true})]]},

{id:'consistencia',n:'Consistencia: tu mejor día',dur:'0:33',esc:[
 ['La regla de consistencia evita que un solo día haga toda la ganancia.',(c,K,p)=>barras(c,K,p,[400,650,350,800,800],0)],
 ['Con un 40 por ciento, si ganaste 3.000 dólares, ningún día puede pasar de 1.200.',(c,K,p)=>barras(c,K,p,[400,650,350,800,800],1200)],
 ['Si un día ganaste 1.500, no perdés la cuenta: seguís operando hasta que ese día pese el 40 por ciento o menos. Con 1.500, necesitás al menos 3.750 de ganancia total.',(c,K,p)=>barras(c,K,p,[400,1500,350,500,500,500],1500/.4*.4,{total:true})],
 ['La cuenta es simple: tu mejor día dividido la ganancia total. Mantenelo debajo del límite y pasás.',(c,K,p)=>{
   const a=tr(p,.05,.4);texto(c,'Mejor día',W/2-200,H/2-30,{t:30,col:K.ink,al:'center',a,peso:700});texto(c,'÷',W/2,H/2-30,{t:44,col:K.muted,al:'center',a});texto(c,'Ganancia total',W/2+200,H/2-30,{t:30,col:K.ink,al:'center',a,peso:700});
   texto(c,'1.500 ÷ 3.750 = 40 %',W/2,H/2+50,{t:34,col:K.up,al:'center',a:tr(p,.45,.7),fam:M});texto(c,'Debajo del límite: pasás',W/2,H/2+110,{t:22,col:K.txt,al:'center',a:tr(p,.7,.9),peso:500});}]]},

{id:'noticias',n:'Noticias y horario',dur:'0:26',esc:[
 ['En la cuenta fondeada, muchas firmas no dejan operar justo cuando sale un dato fuerte.',(c,K,p)=>reloj(c,K,p,false)],
 ['Lo común es una ventana de 2 minutos antes y 2 después de la Fed, el empleo o la inflación.',(c,K,p)=>reloj(c,K,p,true)],
 ['En futuros, además, hay que cerrar todo antes del cierre de la sesión. En Topstep, por ejemplo, a las 15:10 de Chicago.',(c,K,p)=>{
   const a=tr(p,.05,.4);texto(c,'15:10',W/2,H/2-40,{t:96,col:K.ink,al:'center',a,fam:M,peso:600});texto(c,'hora de Chicago',W/2,H/2+40,{t:22,col:K.muted,al:'center',a,peso:500});
   etiqueta(c,'Todo cerrado antes de esta hora',W/2,H/2+110,K.naranja,'center',tr(p,.4,.6));}],
 ['La Cabina te avisa cuando se acerca un dato fuerte, para que estés afuera a tiempo.',(c,K,p)=>{
   const a=tr(p,.05,.35);c.save();c.globalAlpha=a;c.fillStyle=K.rojo;c.beginPath();c.arc(W/2-220,H/2,46,0,7);c.fill();c.restore();
   texto(c,'No toques nada',W/2-150,H/2-18,{t:34,col:K.rojo,a,peso:700});texto(c,'Empleo: NFP sale en 5 min',W/2-150,H/2+24,{t:22,col:K.txt,a:tr(p,.25,.5),peso:500});}]]},

{id:'retiros',n:'Retiros: cuándo cobrás',dur:'0:34',esc:[
 ['Pasar la evaluación no es el objetivo: cobrar sí.',(c,K,p)=>{texto(c,'Pasar',W/2-160,H/2,{t:48,col:K.muted,al:'center',a:tr(p,.05,.3),peso:700});texto(c,'→',W/2,H/2,{t:48,col:K.muted,al:'center',a:tr(p,.3,.45)});texto(c,'Cobrar',W/2+160,H/2,{t:48,col:K.up,al:'center',a:tr(p,.45,.7),peso:700});}],
 ['Muchas firmas piden un colchón de ganancia antes del primer retiro. Por ejemplo, 2.100 dólares en una cuenta de 50.000.',(c,K,p)=>{
   const x0=X0+40,x1=X1-40,y=H/2,v=2600*ease(tr(p,.1,.8)),px=x=>x0+x/3000*(x1-x0);rr(c,x0,y-22,x1-x0,44,10);c.fillStyle=K.panel;c.fill();
   rr(c,x0,y-22,Math.max(20,px(v)-x0),44,10);c.fillStyle=v>=2100?K.up:K.azul;c.fill();
   c.save();c.strokeStyle=K.naranja;c.lineWidth=3;c.setLineDash([6,5]);c.beginPath();c.moveTo(px(2100),y-50);c.lineTo(px(2100),y+50);c.stroke();c.restore();
   etiqueta(c,'Colchón 2.100',px(2100),y-74,K.naranja,'center');texto(c,'Ganancia: '+usd(v)+' USD',x0,y+80,{t:24,col:K.ink,fam:M});
   etiqueta(c,v>=2100?'Ya podés pedir':'Todavía no',x1,y+80,v>=2100?K.up:K.muted,'right',tr(p,.2,.3));}],
 ['Después mirá el mínimo, el tope por retiro y cada cuánto podés pedir: todos los días, cada 5 días ganadores o cada 14 días.',(c,K,p)=>{
   [['Diario','Cada 24 horas'],['5 días ganadores','Ritmo de la firma'],['14 días','Ciclo quincenal']].forEach((x,i)=>{const a=tr(p,.08+i*.2,.28+i*.2),cx=W/2+(i-1)*290;c.save();c.globalAlpha=a;rr(c,cx-130,H/2-70,260,140,14);c.fillStyle=K.panel;c.fill();c.strokeStyle=K.line;c.stroke();c.restore();
     texto(c,x[0],cx,H/2-16,{t:26,col:K.ink,al:'center',a,peso:700});texto(c,x[1],cx,H/2+26,{t:18,col:K.muted,al:'center',a,peso:500});});}],
 ['El reparto suele estar entre el 80 y el 90 por ciento para vos.',(c,K,p)=>{
   const x0=X0+40,x1=X1-40,y=H/2,a=ease(tr(p,.1,.7)),xm=x0+(x1-x0)*.9*a;rr(c,x0,y-30,x1-x0,60,12);c.fillStyle=K.panel;c.fill();
   rr(c,x0,y-30,Math.max(24,xm-x0),60,12);c.fillStyle=K.up;c.fill();texto(c,'Para vos: 90 %',x0+20,y,{t:24,col:'#fff',a:tr(p,.5,.7),peso:700});texto(c,'Firma 10 %',x1-14,y,{t:18,col:K.muted,al:'right',a:tr(p,.6,.8)});}],
 ['Operá la cuenta fondeada igual que la evaluación. Las reglas de pago son las que más cuentas cierran.',(c,K,p)=>{
   texto(c,'Misma disciplina',W/2,H/2-30,{t:44,col:K.ink,al:'center',a:tr(p,.05,.35),peso:700});texto(c,'en la evaluación y en la cuenta fondeada',W/2,H/2+30,{t:24,col:K.muted,al:'center',a:tr(p,.3,.6),peso:500});}]]}
];
/* escenas reutilizables */
function diaEsc(c,K,p,{lim,cae,final,propio}){
  const y=ejes(c,K,[49000,49500,50000,50500],v=>usd(v),48800,50700),n=40,xs=[],ys=[];
  for(let i=0;i<n;i++){xs.push(X0+i/(n-1)*(X1-X0));const base=cae?50000-1080*Math.pow(i/(n-1),1.3):50000+120*Math.sin(i/4)-i*6;ys.push(y(Math.max(48980,base+60*Math.sin(i*1.7))));}
  linea(c,y(49000),K.rojo,{g:2.5,a:lim?tr(p,0,.2):0});etiqueta(c,'Límite diario: −1.000',X1,y(49000)+26,K.rojo,'right',lim?tr(p,.1,.25):0);
  if(propio){linea(c,y(49500),K.up,{g:2.5,dash:[8,6],a:tr(p,.2,.4)});etiqueta(c,'Tu corte: −500',X1,y(49500)-26,K.up,'right',tr(p,.3,.45));}
  const h=ease(tr(p,.15,.8)),k=camino(c,xs,ys,h,K.ink,3);punto(c,xs[k],ys[k],K.ink,5);
  if(final&&h>.97){const a=tr(p,.82,.95);if(final==='pausa'){etiqueta(c,'Pausa hasta mañana',xs[n-1],ys[n-1]-44,K.naranja,'right',a);}else{cruz(c,xs[n-1],ys[n-1],K.rojo,a);etiqueta(c,'Cuenta perdida',xs[n-1],ys[n-1]-44,K.rojo,'right',a);}}
}
function barras(c,K,p,vals,tope,{total}={}){
  const max=1700,y=v=>Y1-v/max*(Y1-Y0),bw=(X1-X0)/vals.length*.6;ejes(c,K,[0,500,1000,1500],v=>usd(v),0,max);
  vals.forEach((v,i)=>{const a=ease(tr(p,.05+i*.1,.3+i*.1)),x=X0+(i+.5)*(X1-X0)/vals.length-bw/2,h=(Y1-y(v))*a,pasa=tope&&v>tope*.999&&!total;
    rr(c,x,Y1-h,bw,Math.max(1,h),6);c.fillStyle=pasa?K.rojo:K.up;c.fill();texto(c,'Día '+(i+1),x+bw/2,Y1+26,{t:15,col:K.muted,al:'center',peso:500});
    if(a>.95)texto(c,usd(v),x+bw/2,Y1-h-16,{t:16,col:K.txt,al:'center',fam:M,peso:500});});
  if(tope&&!total){linea(c,y(tope),K.naranja,{dash:[8,6],a:tr(p,.5,.7)});etiqueta(c,'Tope por día: '+usd(tope),X1,y(tope)-24,K.naranja,'right',tr(p,.55,.7));}
  const tot=vals.reduce((a,b)=>a+b,0);texto(c,'Total: '+usd(tot)+' USD',X0,Y0-40,{t:22,col:K.ink,fam:M,a:tr(p,.6,.8)});
  if(total){const best=Math.max(...vals);texto(c,'Mejor día: '+usd(best)+' = '+Math.round(best/tot*100)+' % del total',X1,Y0-40,{t:22,col:best/tot<=.4?K.up:K.rojo,al:'right',fam:M,a:tr(p,.7,.9)});}
}
function reloj(c,K,p,ventana){
  const y=H/2,x0=X0,x1=X1,t0=-6,t1=6,x=m=>x0+(m-t0)/(t1-t0)*(x1-x0);linea(c,y,K.line,{g:3});
  for(let m=t0;m<=t1;m+=2){c.save();c.fillStyle=K.muted;c.font='500 15px '+M;c.textAlign='center';c.fillText((m>0?'+':'')+m+' min',x(m),y+40);c.restore();}
  const a=tr(p,.05,.3);c.save();c.globalAlpha=a;c.fillStyle=K.rojo;c.beginPath();c.arc(x(0),y,9,0,7);c.fill();c.restore();etiqueta(c,'Sale el dato',x(0),y-50,K.rojo,'center',a);
  if(ventana){const b=ease(tr(p,.3,.7));c.save();c.globalAlpha=.18;c.fillStyle=K.rojo;c.fillRect(x(-2*b),y-90,x(2*b)-x(-2*b),180);c.restore();etiqueta(c,'Prohibido operar: 2 min antes y 2 después',W/2,y+100,K.rojo,'center',tr(p,.6,.8));}
}

/* ---------- reproductor ---------- */
const IDX={};let audios=null;
fetch('voz/indice.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{audios=j;}).catch(()=>{});
function Reproductor(box){
  const lista=el('div',{class:'vlista',role:'tablist'}),cv=el('canvas',{class:'vcanvas',role:'img'}),sub=el('p',{class:'vsub'}),
    bP=el('button',{type:'button',class:'vbtn','aria-label':'Reproducir'}),bS=el('button',{type:'button',class:'vbtn','aria-label':'Silenciar'}),
    segs=el('div',{class:'vsegs'}),tapa=el('button',{type:'button',class:'vtapa'});
  const caja=el('div',{class:'vplayer'},el('div',{class:'vpanel'},cv,tapa),sub,el('div',{class:'vctl'},bP,segs,bS));
  box.append(lista,caja);
  let v=V[0],i=0,t=0,dur=6,on=false,mute=false,au=new Audio(),ult=0,raf=0;au.preload='auto';au.setAttribute('playsinline','');
  const est=s=>Math.max(4.5,s.length*.068+1);
  function dim(){const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth||W;FS=Math.max(1,Math.min(2.2,560/w));cv.width=w*d;cv.height=w*9/16*d;}
  function dibujar(){const c=cv.getContext('2d'),K=C(),s=cv.width/W;c.setTransform(s,0,0,s,0,0);c.fillStyle=K.bg;c.fillRect(0,0,W,H);
    texto(c,v.n,40,48,{t:22,col:K.muted,peso:600});texto(c,(i+1)+' / '+v.esc.length,W-40,48,{t:18,col:K.muted,al:'right',fam:M,peso:500});
    v.esc[i][1](c,K,cl(t/dur,0,1));}
  function escena(k){i=k;t=0;sub.textContent=v.esc[i][0];dur=est(v.esc[i][0]);segs.replaceChildren(...v.esc.map((_,j)=>el('button',{type:'button',class:'vseg'+(j<i?' ok':j===i?' on':''),'aria-label':'Escena '+(j+1),onclick:()=>{escena(j);if(!on)play();}},el('i',{style:j===i?'width:0%':''}))));
    const h=audios&&audios.videos&&audios.videos[v.id];au.pause();if(h&&h[i]&&!mute){au.src='voz/'+v.id+'-'+i+'.m4a?v='+h[i];au.onloadedmetadata=()=>{if(isFinite(au.duration))dur=Math.max(dur*.6,au.duration+.7);};if(on)au.play().catch(()=>{});}
    dibujar();}
  function cuadro(ts){if(!on)return;const dt=ult?(ts-ult)/1000:0;ult=ts;t+=dt;const b=segs.children[i]&&segs.children[i].firstChild;if(b)b.style.width=cl(t/dur*100,0,100)+'%';
    dibujar();if(t>=dur){if(i<v.esc.length-1)escena(i+1);else{fin();return;}}raf=requestAnimationFrame(cuadro);}
  function play(){on=true;ult=0;tapa.hidden=true;bP.innerHTML='❚❚';bP.setAttribute('aria-label','Pausar');if(au.src&&!mute)au.play().catch(()=>{});raf=requestAnimationFrame(cuadro);if(window.medirAccion)medirAccion('vio-leccion');}
  function pausa(){on=false;cancelAnimationFrame(raf);au.pause();bP.innerHTML='▶';bP.setAttribute('aria-label','Reproducir');}
  function fin(){pausa();tapa.hidden=false;tapa.replaceChildren(el('span',{class:'vplay',text:'↻'}),el('span',{text:'Ver de nuevo'}));t=dur;dibujar();const k=V.indexOf(v);if(k<V.length-1)sig.hidden=false;}
  const sig=el('button',{type:'button',class:'btn main vsig',hidden:'',onclick:()=>{elegir(V[V.indexOf(v)+1]);play();}},'Siguiente video');caja.append(sig);
  function elegir(x){pausa();v=x;sig.hidden=true;[...lista.children].forEach(b=>b.setAttribute('aria-selected',String(b.dataset.id===x.id)));
    tapa.hidden=false;tapa.replaceChildren(el('span',{class:'vplay',text:'▶'}),el('span',{text:x.dur+' · con narración en voz natural (IA)'}));escena(0);}
  lista.append(...V.map(x=>el('button',{type:'button',role:'tab','data-id':x.id,onclick:()=>elegir(x)},el('b',{text:x.n}),el('span',{text:x.dur}))));
  bP.onclick=()=>on?pausa():play();tapa.onclick=()=>{if(t>=dur&&i===v.esc.length-1)escena(0);play();};
  bS.onclick=()=>{mute=!mute;bS.textContent=mute?'🔇':'🔊';if(mute)au.pause();else if(on&&au.src)au.play().catch(()=>{});};bS.textContent='🔊';
  cv.onclick=()=>on?pausa():play();
  dim();addEventListener('resize',()=>{dim();dibujar();});
  new MutationObserver(()=>dibujar()).observe(document.documentElement,{attributes:true,attributeFilter:['data-tema']});
  elegir(V[0]);bP.innerHTML='▶';
}
function el(t,p,...k){const n=document.createElement(t);for(const a in p||{}){const v=p[a];if(v==null||v===false)continue;if(a==='class')n.className=v;else if(a==='text')n.textContent=v;else if(a.startsWith('on'))n.addEventListener(a.slice(2),v);else n.setAttribute(a,v);}for(const c of k.flat())if(c!=null&&c!==false)n.append(c);return n;}
window.VIDEOS_FONDEO={V,Reproductor};
})();
