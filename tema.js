/* Modo oscuro y modo descanso. Se elige con el botón del encabezado y queda guardado en el dispositivo.
   Descanso: colores cálidos, menos luz azul, menos contraste y sin animaciones, para cuidar la vista de noche. */
(function(){
  var K='valenttiel-tema',M={oscuro:['☾','Modo oscuro'],descanso:['☕','Modo descanso']};
  var t='oscuro';try{t=localStorage.getItem(K)||'oscuro'}catch(e){}
  if(!M[t])t='oscuro';
  document.documentElement.setAttribute('data-tema',t);
  function poner(n){t=n;document.documentElement.setAttribute('data-tema',n);try{localStorage.setItem(K,n)}catch(e){}
    var c=document.querySelector('meta[name=theme-color]');if(c)c.setAttribute('content',n==='descanso'?'#1D1A16':'#131722');pinta();}
  var b=null;
  function pinta(){if(!b)return;var otro=t==='oscuro'?'descanso':'oscuro';b.textContent=M[otro][0];b.title='Pasar a '+M[otro][1].toLowerCase();b.setAttribute('aria-label','Pasar a '+M[otro][1].toLowerCase());b.setAttribute('aria-pressed',String(t==='descanso'));}
  function armar(){
    b=document.createElement('button');b.type='button';b.className='modo';b.onclick=function(){poner(t==='oscuro'?'descanso':'oscuro')};
    var dest=document.querySelector('.top .wrap .clock')||null;
    if(dest)dest.parentNode.insertBefore(b,dest.nextSibling);
    else{var nav=document.querySelector('header.top nav')||document.querySelector('header nav');if(nav)nav.appendChild(b);else{b.classList.add('flota');document.body.appendChild(b);}}
    pinta();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',armar);else armar();
})();
