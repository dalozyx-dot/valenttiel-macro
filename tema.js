/* Mudanza del 28/12/2026: quien llega desde la dirección vieja trae su progreso en el enlace.
   Solo se acepta si viene de esa página (referrer), solo claves conocidas y sin pisar lo que ya haya acá. */
(function(){
  var h=location.hash,i=h.indexOf('mudanza=');if(i<0)return;
  try{
    if(new URL(document.referrer).origin==='https://dalozyx-dot.github.io'){
      var d=JSON.parse(decodeURIComponent(h.slice(i+8)));
      for(var k in d.g)if(/^(valenttiel-|vt-)[a-z0-9-]+$/.test(k)&&typeof d.g[k]==='string'&&localStorage.getItem(k)===null)localStorage.setItem(k,d.g[k]);
      h=typeof d.h==='string'?d.h:'';
    }else h='';
  }catch(e){h=''}
  history.replaceState(null,'',location.pathname+location.search+h);
})();
/* Modos Día, Noche y Descanso. Se eligen en el encabezado de cualquier página y quedan guardados en el dispositivo.
   Descanso: colores cálidos, menos luz azul, menos contraste y sin animaciones.
   window.TEMA.claro dice si el modo es claro; al cambiar se avisa con el evento "tema" (lo usan los gráficos de TradingView). */
(function(){
  var K='valenttiel-tema',R=document.documentElement,
  M={dia:['Día','#F5F7FB','<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'],
     noche:['Noche','#131722','<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/>'],
     descanso:['Descanso','#1D1A16','<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>']};
  function leer(){var t=null;try{t=localStorage.getItem(K)}catch(e){}return M[t]?t:'noche';}   /* "oscuro" era el nombre viejo de Noche */
  var t=leer(),bs={};
  function aplicar(n){
    var antes=t==='dia';t=n;R.setAttribute('data-tema',n);window.TEMA={modo:n,claro:n==='dia'};
    var c=document.querySelector('meta[name=theme-color]');if(c)c.setAttribute('content',M[n][1]);
    for(var k in bs)bs[k].setAttribute('aria-pressed',String(k===n));
    if(antes!==(n==='dia'))window.dispatchEvent(new Event('tema'));
  }
  aplicar(t);
  function armar(){
    var g=document.createElement('div');g.className='modos';g.setAttribute('role','group');g.setAttribute('aria-label','Modo de pantalla');
    Object.keys(M).forEach(function(k){
      var b=bs[k]=document.createElement('button');b.type='button';b.title='Modo '+M[k][0].toLowerCase();
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+M[k][2]+'</svg><span>'+M[k][0]+'</span>';
      b.onclick=function(){aplicar(k);try{localStorage.setItem(K,k)}catch(e){}};g.appendChild(b);
    });
    var r=document.querySelector('.top .wrap .clock'),h=document.querySelector('header.top');
    if(r)r.parentNode.insertBefore(g,r.nextSibling);else if(h)h.appendChild(g);else{g.classList.add('flota');document.body.appendChild(g);}
    aplicar(t);
  }
  window.addEventListener('storage',function(e){if(e.key===K)aplicar(leer())});   /* otra pestaña abierta */
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',armar);else armar();
})();
