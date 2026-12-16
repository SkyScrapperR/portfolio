// Skyscraper — interactions (vanilla, rAF + IO). ~10KB.
(function(){
'use strict';
var doc=document, root=doc.documentElement;
root.classList.add('js');root.classList.remove('no-js');
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
var finePointer=matchMedia('(hover: hover) and (pointer: fine)').matches;
var lerp=function(a,b,t){return a+(b-a)*t};
var clamp=function(v,mn,mx){return Math.min(mx,Math.max(mn,v))};

/* ---------- intro: staggered mask reveal ---------- */
doc.addEventListener('DOMContentLoaded',function(){
  requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add('ready')})});
});

/* ---------- scroll progress bar ---------- */
var bar=doc.querySelector('.progress');
if(bar&&!reduced){
  var tick=false;
  addEventListener('scroll',function(){
    if(tick)return;tick=true;
    requestAnimationFrame(function(){
      var h=root.scrollHeight-innerHeight;
      bar.style.transform='scaleX('+(h>0?scrollY/h:0)+')';tick=false;
    });
  },{passive:true});
}

/* ---------- reveal on scroll (batch-staggered) ---------- */
var els=[].slice.call(doc.querySelectorAll('[data-reveal]'));
if(reduced||!('IntersectionObserver' in window)){
  els.forEach(function(el){el.classList.add('is-visible')});
}else{
  var io=new IntersectionObserver(function(entries){
    entries.filter(function(e){return e.isIntersecting})
      .sort(function(a,b){return a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left})
      .forEach(function(e,i){
        e.target.style.setProperty('--delay',Math.min(i,5)*70+'ms');
        e.target.classList.add('is-visible');io.unobserve(e.target);
      });
  },{rootMargin:'0px 0px -8% 0px',threshold:.08});
  els.forEach(function(el){io.observe(el)});
}

/* ---------- stats count-up (triggered when visible) ---------- */
(function(){
  var nums=[].slice.call(doc.querySelectorAll('[data-count]'));
  if(!nums.length)return;
  var show=function(n){n.textContent=n.getAttribute('data-count')};
  if(reduced||!('IntersectionObserver' in window)){nums.forEach(show);return}
  var nio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target,target=+el.getAttribute('data-count');
      nio.unobserve(el);
      if(!target){show(el);return}
      var t0=null,dur=1400;
      var step=function(t){
        if(t0===null)t0=t;
        var k=Math.min((t-t0)/dur,1);
        k=1-Math.pow(1-k,3); // easeOutCubic
        el.textContent=Math.round(target*k);
        if(k<1)requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },{threshold:.5});
  nums.forEach(function(n){nio.observe(n)});
})();

/* ---------- custom cursor + magnetic elements ---------- */
if(finePointer&&!reduced){
  root.classList.add('has-cursor');
  var dot=doc.createElement('div'),ring=doc.createElement('div');
  dot.className='cursor-dot';ring.className='cursor-ring';ring.setAttribute('aria-hidden','true');dot.setAttribute('aria-hidden','true');
  doc.body.append(dot,ring);
  var mx=innerWidth/2,my=innerHeight/2,rx=mx,ry=my,raf=null;
  var loop=function(){
    rx=lerp(rx,mx,.16);ry=lerp(ry,my,.16);
    dot.style.transform='translate('+mx+'px,'+my+'px)';
    ring.style.transform='translate('+rx+'px,'+ry+'px)';
    raf=requestAnimationFrame(loop);
  };
  loop();
  addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY},{passive:true});
  var HOT='a,button,[data-magnetic]';
  doc.addEventListener('mouseover',function(e){if(e.target.closest(HOT))ring.classList.add('hot')});
  doc.addEventListener('mouseout',function(e){if(e.target.closest(HOT))ring.classList.remove('hot')});
  // magnetic: element drifts toward cursor
  doc.querySelectorAll('[data-magnetic]').forEach(function(el){
    el.addEventListener('mousemove',function(e){
      var r=el.getBoundingClientRect();
      var dx=(e.clientX-r.left-r.width/2)/r.width, dy=(e.clientY-r.top-r.height/2)/r.height;
      el.style.transform='translate('+dx*10+'px,'+dy*8+'px)';
    });
    el.addEventListener('mouseleave',function(){
      el.style.transition='transform .45s cubic-bezier(.22,1,.36,1)';
      el.style.transform='';
      setTimeout(function(){el.style.transition=''},460);
    });
  });
  // auto-mark magnetic CTAs
  doc.querySelectorAll('.btn').forEach(function(b){b.setAttribute('data-magnetic','')});
}

/* ---------- project cards: tilt + spotlight ---------- */
if(finePointer&&!reduced){
  doc.querySelectorAll('.card').forEach(function(card){
    card.addEventListener('mousemove',function(e){
      var r=card.getBoundingClientRect();
      var px=(e.clientX-r.left)/r.width, py=(e.clientY-r.top)/r.height;
      card.style.setProperty('--mx',px*100+'%');
      card.style.setProperty('--my',py*100+'%');
      card.style.transform='perspective(900px) rotateX('+((py-.5)*-5)+'deg) rotateY('+((px-.5)*5)+'deg)';
    });
    card.addEventListener('mouseleave',function(){
      card.style.transition='transform .5s cubic-bezier(.22,1,.36,1)';
      card.style.transform='';
      setTimeout(function(){card.style.transition=''},520);
    });
  });
}

/* ---------- case study: sticky section nav + scroll-spy ---------- */
(function(){
  var art=doc.querySelector('article.case');
  if(!art)return;
  var hs=[].slice.call(art.querySelectorAll('h2'));
  if(hs.length<2)return;
  hs.forEach(function(h,i){
    if(!h.id)h.id='sec-'+(h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||('sec-'+i));
  });
  if(reduced)return;
  var nav=doc.createElement('nav');
  nav.className='secnav';nav.setAttribute('aria-label','Navigasi bagian');
  nav.innerHTML=hs.map(function(h){return '<a href="#'+h.id+'">'+h.textContent+'</a>'}).join('');
  art.insertBefore(nav,art.firstChild);
  var links={};
  [].slice.call(nav.querySelectorAll('a')).forEach(function(a){links[a.getAttribute('href').slice(1)]=a});
  var spy=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      [].slice.call(nav.querySelectorAll('a')).forEach(function(a){a.removeAttribute('aria-current')});
      var a=links[e.target.id];
      if(a)a.setAttribute('aria-current','true');
    });
  },{rootMargin:'-20% 0px -70% 0px'});
  hs.forEach(function(h){spy.observe(h)});
})();

/* ---------- case study: reading time ---------- */
(function(){
  var art=doc.querySelector('article.case');
  if(!art)return;
  var words=art.textContent.trim().split(/\s+/).length;
  var min=Math.max(1,Math.round(words/200));
  var h=art.querySelector('header .chips');
  if(!h)return;
  var m=doc.createElement('p');
  m.className='meta-row small mut';
  m.textContent='≈ '+min+' menit baca';
  h.parentNode.insertBefore(m,h.nextSibling);
})();

/* ---------- case study: image lightbox ---------- */
(function(){
  var figs=[].slice.call(doc.querySelectorAll('.shotgrid figure'));
  if(!figs.length)return;
  var lb=doc.createElement('div');
  lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Pratinjau gambar');
  lb.innerHTML='<button type="button" aria-label="Tutup gambar">×</button><img alt="Pratinjau gambar"><figcaption></figcaption>';
  doc.body.appendChild(lb);
  var img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),lastFocus=null;
  function close(){lb.classList.remove('open');if(lastFocus)lastFocus.focus()}
  lb.querySelector('button').addEventListener('click',close);
  lb.addEventListener('click',function(e){if(e.target===lb)close()});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&lb.classList.contains('open'))close()});
  figs.forEach(function(f){
    var im=f.querySelector('img');
    f.addEventListener('click',function(){
      lastFocus=f.querySelector('img');
      img.src=im.src;img.alt=im.alt;
      cap.textContent=(f.querySelector('figcaption')||{}).textContent||'';
      lb.classList.add('open');
      lb.querySelector('button').focus();
    });
    im.setAttribute('tabindex','0');
    im.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();f.click()}});
  });
})();

/* ---------- project filter (built from data-cat, so no-JS shows all) ---------- */
(function(){
  var grid=doc.querySelector('#projects .grid');
  if(!grid)return;
  var cards=[].slice.call(grid.querySelectorAll('.card[data-cat]'));
  if(cards.length<3)return;
  var cats=[];cards.forEach(function(c){var k=c.getAttribute('data-cat');if(cats.indexOf(k)<0)cats.push(k)});
  var bar=doc.createElement('div');
  bar.className='filters';bar.setAttribute('role','group');bar.setAttribute('aria-label','Saring proyek');
  var status=doc.getElementById('filter-status');
  var all=cards.length;
  var mk=function(label,val){
    var b=doc.createElement('button');
    b.type='button';b.textContent=label;b.setAttribute('aria-pressed',val===null?'true':'false');
    b.addEventListener('click',function(){
      [].slice.call(bar.children).forEach(function(o){o.setAttribute('aria-pressed','false')});
      b.setAttribute('aria-pressed','true');
      var n=0;
      cards.forEach(function(c){
        var ok=val===null||c.getAttribute('data-cat')===val;
        c.hidden=!ok;if(ok)n++;
      });
      if(status)status.textContent=val===null?(all+' proyek'):(n+' proyek — '+val);
    });
    return b;
  };
  bar.appendChild(mk('Semua',null));
  cats.forEach(function(k){bar.appendChild(mk(k,k))});
  grid.parentNode.insertBefore(bar,status||grid);
  if(status)status.textContent=all+' proyek';
})();

/* ---------- canvas starfield / constellation background ---------- */
var cv=doc.getElementById('bg');
if(cv&&cv.getContext&&!reduced){
  var ctx=cv.getContext('2d'),W,H,ps=[],dpr=Math.min(devicePixelRatio||1,2);
  var N=innerWidth<700?36:80;
  var resize=function(){
    W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr;
    cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    while(ps.length<N)ps.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25,r:Math.random()*1.4+.6});
    ps.length=N;
  };
  resize();addEventListener('resize',resize);
  var cx=-1e4,cy=-1e4;
  addEventListener('mousemove',function(e){cx=e.clientX;cy=e.clientY},{passive:true});
  var running=true;
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){running=es[0].isIntersecting},{threshold:0}).observe(doc.body);
  }
  doc.addEventListener('visibilitychange',function(){running=!doc.hidden});
  var frame=function(){
    if(running){
      ctx.clearRect(0,0,innerWidth,innerHeight);
      var i,j,p,q,dx,dy,d;
      // links
      ctx.lineWidth=.6;
      for(i=0;i<N;i++){p=ps[i];
        for(j=i+1;j<N;j++){q=ps[j];
          dx=p.x-q.x;dy=p.y-q.y;
          if(dx*dx+dy*dy<14400){ // 120px
            d=1-Math.sqrt(dx*dx+dy*dy)/120;
            ctx.strokeStyle='rgba(178,141,255,'+(d*.22)+')';
            ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
          }
        }
        // link to cursor
        dx=p.x-cx;dy=p.y-cy;
        if(dx*dx+dy*dy<25600){ // 160px
          d=1-Math.sqrt(dx*dx+dy*dy)/160;
          ctx.strokeStyle='rgba(255,180,84,'+(d*.5)+')';
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(cx,cy);ctx.stroke();
        }
      }
      // dots + drift
      for(i=0;i<N;i++){p=ps[i];
        p.x+=p.vx;p.y+=p.vy;
        if(p.x<0||p.x>innerWidth)p.vx*=-1;
        if(p.y<0||p.y>innerHeight)p.vy*=-1;
        ctx.fillStyle='rgba(236,234,242,.55)';
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.2832);ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  };
  frame();
}
})();
