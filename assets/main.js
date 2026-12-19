// Skyscraper — interactions (vanilla, rAF + IO). ~10KB.
(function(){
'use strict';
var doc=document, root=doc.documentElement;
root.classList.add('js');root.classList.remove('no-js');
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
var finePointer=matchMedia('(hover: hover) and (pointer: fine)').matches;
var lerp=function(a,b,t){return a+(b-a)*t};
var clamp=function(v,mn,mx){return Math.min(mx,Math.max(mn,v))};

/* ---------- theme: prefers-color-scheme default, localStorage persist, no flash ---------- */
/* inline head script sets html[data-theme] before CSS paints; here we wire the toggle button */
(function(){
  var btn=doc.getElementById('theme-toggle');
  var apply=function(t){root.setAttribute('data-theme',t);
    doc.querySelectorAll('meta[name=theme-color]').forEach(function(m){m.content=t==='light'?'#ffffff':'#07070c'});
    if(btn)btn.setAttribute('aria-pressed',t==='light'?'true':'false');
  };
  var cur=function(){return root.getAttribute('data-theme')==='light'?'light':'dark'};
  if(btn)btn.addEventListener('click',function(){
    var next=cur()==='light'?'dark':'light';
    try{localStorage.setItem('theme',next)}catch(_){}
    apply(next);
  });
  apply(cur()); /* sync aria-pressed with theme the inline head script already set */
  matchMedia('(prefers-color-scheme: light)').addEventListener('change',function(e){
    var saved=null;try{saved=localStorage.getItem('theme')}catch(_){}
    if(!saved)apply(e.matches?'light':'dark');
  });
})();

/* ---------- intro: staggered mask reveal ---------- */
doc.addEventListener('DOMContentLoaded',function(){
  requestAnimationFrame(function(){requestAnimationFrame(function(){root.classList.add('ready')})});
});

/* ---------- scroll progress bar + section counter ---------- */
var bar=doc.querySelector('.progress');
if(bar){
  /* section counter lives inside the progress bar (aria-hidden; decorative) */
  var counter=doc.createElement('span');
  counter.className='progress-sec';
  counter.setAttribute('aria-hidden','true');
  bar.appendChild(counter);
  var sections=[].slice.call(doc.querySelectorAll('main section[id]'));
  var secNames=function(){
    var en=root.lang==='en';
    return sections.map(function(s){
      var h=s.querySelector('h2');
      if(!h)return '';
      var num=h.querySelector('.num');
      return num?num.textContent:h.textContent.trim().split(/\s+/)[0];
    });
  }();
  var home=location.pathname.replace(/[^/]*$/,'');
  var tick=false;
  var update=function(){
    tick=false;
    var h=root.scrollHeight-innerHeight;
    var p=h>0?scrollY/h:0;
    bar.style.transform='scaleX('+p+')';
    if(sections.length&&!reduced&&location.pathname===home+'index.html'||location.pathname===home){
      var cur=0;
      var mid=scrollY+innerHeight*.4;
      for(var i=0;i<sections.length;i++){
        if(sections[i].getBoundingClientRect().top+scrollY<=mid)cur=i;
      }
      counter.textContent=secNames[cur]?secNames[cur]+' · ':'';
    } else counter.textContent='';
  };
  if(!reduced){
    addEventListener('scroll',function(){
      if(tick)return;tick=true;
      requestAnimationFrame(update);
    },{passive:true});
    update();
  }

  /* subtle hero parallax (transform-only, reduced-motion safe) */
  var heroInner=doc.querySelector('.hero .wrap');
  if(heroInner&&!reduced&&finePointer){
    var ptick=false;
    addEventListener('scroll',function(){
      if(ptick)return;ptick=true;
      requestAnimationFrame(function(){
        var y=Math.min(scrollY,700);
        heroInner.style.transform='translateY('+(y*.12)+'px)';
        heroInner.style.opacity=String(clamp(1-y/700,.55,1));
        ptick=false;
      });
    },{passive:true});
  }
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
  /* decimal-aware formatting: "3,67" keeps the source's comma decimal style */
  var fmt=function(v,src){
    var s=String(src),dec=s.indexOf(',')>-1?(s.split(',')[1]||'').length:(s.split('.')[1]||'').length;
    var out=v.toFixed(dec);
    return s.indexOf(',')>-1?out.replace('.',','):out;
  };
  var show=function(n){n.textContent=n.getAttribute('data-count')};
  if(reduced||!('IntersectionObserver' in window)){nums.forEach(show);return}
  var nio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target,src=el.getAttribute('data-count'),target=parseFloat(src.replace(',','.'));
      nio.unobserve(el);
      if(!target){show(el);return}
      var t0=null,dur=1400;
      var step=function(t){
        if(t0===null)t0=t;
        var k=Math.min((t-t0)/dur,1);
        k=1-Math.pow(1-k,3); // easeOutCubic
        el.textContent=fmt(target*k,src);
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
  if(!art||!art.querySelector('.nextprev'))return; // case studies only — kontak uses article.case too
  var hs=[].slice.call(art.querySelectorAll('h2'));
  if(hs.length<2)return;
  hs.forEach(function(h,i){
    if(!h.id)h.id='sec-'+(h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||('sec-'+i));
    /* copy-link anchor on each section heading */
    var a=doc.createElement('a');
    a.className='hlink';a.href='#'+h.id;
    a.setAttribute('aria-label',(document.documentElement.lang==='en'?'Link to section: ':'Tautan ke bagian: ')+h.textContent);
    a.textContent='#';
    a.addEventListener('click',function(ev){
      ev.preventDefault();
      var url=location.href.split('#')[0]+'#'+h.id;
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(url);
        a.classList.add('copied');a.textContent='✓';
        setTimeout(function(){a.classList.remove('copied');a.textContent='#'},1200);
      }else{location.hash=h.id}
    });
    h.appendChild(a);
  });
  if(reduced)return;
  var nav=doc.createElement('nav');
  nav.className='secnav';nav.setAttribute('aria-label',document.documentElement.lang==='en'?'Section navigation':'Navigasi bagian');
  nav.innerHTML=hs.map(function(h){return '<a href="#'+h.id+'">'+h.firstChild.textContent+'</a>'}).join('');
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
  var en=root.getAttribute('lang')==='en'||document.documentElement.lang==='en';m.textContent='≈ '+min+(en?' min read':' menit baca');
  h.parentNode.insertBefore(m,h.nextSibling);
})();

/* ---------- case study: image lightbox ---------- */
(function(){
  var figs=[].slice.call(doc.querySelectorAll('.shotgrid figure,.leadshot figure'));
  if(!figs.length)return;
  var lb=doc.createElement('div');
  lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');var en=document.documentElement.lang==='en';lb.setAttribute('aria-label',en?'Image preview':'Pratinjau gambar');
  lb.innerHTML='<button type="button" aria-label="'+(en?'Close image':'Tutup gambar')+'">×</button>'+
    '<img alt="'+(en?'Image preview':'Pratinjau gambar')+'">'+
    '<figcaption></figcaption>'+
    '<button type="button" class="lb-prev" aria-label="'+(en?'Previous image':'Gambar sebelumnya')+'">‹</button>'+
    '<button type="button" class="lb-next" aria-label="'+(en?'Next image':'Gambar berikutnya')+'">›</button>'+
    '<p class="lb-count" aria-live="polite"></p>';
  doc.body.appendChild(lb);
  var img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),count=lb.querySelector('.lb-count'),lastFocus=null,cur=0;
  function show(i){
    cur=(i+figs.length)%figs.length;
    var f=figs[cur],im=f.querySelector('img');
    img.src=im.src;img.alt=im.alt;
    cap.textContent=(f.querySelector('figcaption')||{}).textContent||'';
    count.textContent=(cur+1)+' / '+figs.length;
  }
  function close(){lb.classList.remove('open');if(lastFocus)lastFocus.focus()}
  /* focus trap: keep Tab inside the open dialog */
  lb.addEventListener('keydown',function(e){
    if(e.key!=='Tab')return;
    var f=[].slice.call(lb.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null});
    if(!f.length)return;
    var first=f[0],last=f[f.length-1];
    if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus()}
  });
  lb.querySelector('button[aria-label="'+(en?'Close image':'Tutup gambar')+'"]').addEventListener('click',close);
  lb.querySelector('.lb-prev').addEventListener('click',function(){show(cur-1)});
  lb.querySelector('.lb-next').addEventListener('click',function(){show(cur+1)});
  lb.addEventListener('click',function(e){if(e.target===lb)close()});
  addEventListener('keydown',function(e){
    if(!lb.classList.contains('open'))return;
    if(e.key==='Escape')close();
    else if(e.key==='ArrowLeft')show(cur-1);
    else if(e.key==='ArrowRight')show(cur+1);
  });
  figs.forEach(function(f,i){
    var im=f.querySelector('img');
    f.addEventListener('click',function(){
      lastFocus=im;show(i);
      lb.classList.add('open');
      lb.querySelector('button[aria-label="'+(en?'Close image':'Tutup gambar')+'"]').focus();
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
  bar.className='filters';bar.setAttribute('role','group');var en=document.documentElement.lang==='en';bar.setAttribute('aria-label',en?'Filter projects':'Saring proyek');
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
        c.hidden=!ok;if(ok){n++;c.classList.add('is-visible')} // IO can miss display:none→block toggles
      });
      if(status)status.textContent=val===null?(all+(en?' projects':' proyek')):(n+(en?' projects — ':' proyek — ')+val);
    });
    return b;
  };
  bar.appendChild(mk(en?'All':'Semua',null));
  cats.forEach(function(k){bar.appendChild(mk(k,k))});
  grid.parentNode.insertBefore(bar,status||grid);
  if(status)status.textContent=all+(en?' projects':' proyek');
})();

/* ---------- back-to-top (case studies only, motion ok) ---------- */
if(!reduced){
  var art=doc.querySelector('article.case');
  if(art&&art.scrollHeight>doc.documentElement.clientHeight*2.5){
    var bt=doc.createElement('a');
    bt.className='totop';bt.href='#main';bt.setAttribute('aria-label',document.documentElement.lang==='en'?'Back to top':'Kembali ke atas');bt.setAttribute('role','button');
    bt.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    var tt=false;
    var onScroll=function(){
      if(tt)return;tt=true;
      requestAnimationFrame(function(){
        bt.classList.toggle('show',scrollY>innerHeight*1.2);tt=false;
      });
    };
    addEventListener('scroll',onScroll,{passive:true});onScroll();
    doc.body.appendChild(bt);
  }
}

/* ---------- homepage nav scroll-spy ---------- */
if(location.pathname.indexOf('index')>-1||location.pathname.endsWith('/')){
  var spyMap={};
  [].slice.call(doc.querySelectorAll('nav a[href*="#"]')).forEach(function(a){
    var id=a.getAttribute('href').split('#')[1];
    if(id&&doc.getElementById(id))spyMap[id]=a;
  });
  var spyIds=Object.keys(spyMap);
  if(spyIds.length&&'IntersectionObserver' in window){
    var nspy=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){
          spyIds.forEach(function(id){spyMap[id].removeAttribute('aria-current')});
          spyMap[e.target.id].setAttribute('aria-current','true');
        }
      });
    },{rootMargin:'-40% 0px -55% 0px'});
    spyIds.forEach(function(id){nspy.observe(doc.getElementById(id))});
  }
}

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

/* ---------- command palette (Ctrl+K / '/') ---------- */
(function(){
  var en=document.documentElement.lang==='en';
  var dlg=null,input=null,list=null,items=[],sel=0,lastFocus=null;
  /* base prefix for links, derived from the logo href (index.html | ../index.html | ...) */
  var logo=doc.querySelector('header.site .logo');
  var base=logo?logo.getAttribute('href').replace(/index\.html.*$/,''):'';
  function buildItems(){
    var out=[];
    doc.querySelectorAll('#projects .card').forEach(function(c){
      var h=c.querySelector('h3'),t=c.querySelector('.tag');
      if(h)out.push({label:h.textContent,detail:t?t.textContent:'',href:c.getAttribute('href'),kind:en?'Project':'Proyek'});
    });
    var pages=en?[
      ['Home','index.html','Page'],['Projects','index.html#projects','Section'],['Notes','notes/index.html','Page'],['About','index.html#about','Section'],
      ['CV','cv/index.html','Page'],['Contact','contact.html','Page']
    ]:[
      ['Beranda','index.html','Halaman'],['Proyek','index.html#projects','Bagian'],['Catatan','notes/index.html','Halaman'],['Tentang','index.html#about','Bagian'],
      ['CV','cv/index.html','Halaman'],['Kontak','kontak.html','Halaman']
    ];
    pages.forEach(function(p){out.push({label:p[0],detail:p[2],href:p[1],kind:p[2]})});
    return out;
  }
  function fuzzy(q,s){
    q=q.toLowerCase();s=s.toLowerCase();
    if(!q)return 1;
    var qi=0,score=0,prev=-2;
    for(var i=0;i<s.length&&qi<q.length;i++){
      if(s[i]===q[qi]){
        score+=i===prev+1?3:1;
        if(i===0||s[i-1]===' ')score+=2;
        prev=i;qi++;
      }
    }
    return qi===q.length?score:0;
  }
  function render(){
    var q=input.value.trim();
    var ranked=items.map(function(it){return {it:it,s:Math.max(fuzzy(q,it.label),fuzzy(q,it.detail)*.5)}})
      .filter(function(r){return r.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,8);
    sel=0;
    list.innerHTML=ranked.map(function(r,i){
      return '<li role="option" aria-selected="'+(i===0)+'" data-href="'+r.it.href+'"><span class="p-kind">'+r.it.kind+'</span><span class="p-label">'+r.it.label+'</span><span class="p-detail">'+r.it.detail+'</span></li>';
    }).join('')||'<li class="p-empty" role="option" aria-selected="false">'+(en?'No matches':'Tidak ada hasil')+'</li>';
  }
  function go(el){
    var href=el&&el.getAttribute('data-href');
    if(!href)return;
    if(href.charAt(0)==='#'){var t=doc.getElementById(href.slice(1));if(t){close();t.scrollIntoView();history.replaceState(null,'',href)}return}
    location.href=base+href;
  }
  function move(d){
    var opts=[].slice.call(list.querySelectorAll('[data-href]'));
    if(!opts.length)return;
    opts[sel]&&opts[sel].setAttribute('aria-selected','false');
    sel=(sel+d+opts.length)%opts.length;
    opts[sel].setAttribute('aria-selected','true');
    opts[sel].scrollIntoView({block:'nearest'});
  }
  function close(){dlg.classList.remove('open');if(lastFocus)lastFocus.focus()}
  function open(){
    if(!dlg){
      dlg=doc.createElement('div');dlg.className='palette';dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');
      dlg.setAttribute('aria-label',en?'Search projects and pages':'Cari proyek dan halaman');
      dlg.innerHTML='<div class="palette-box"><input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="'+(en?'Type to search…':'Ketik untuk mencari…')+'"><ul id="palette-list" role="listbox"></ul><p class="palette-hint">'+(en?'↑↓ navigate · Enter open · Esc close':'↑↓ navigasi · Enter buka · Esc tutup')+'</p></div>';
      doc.body.appendChild(dlg);
      input=dlg.querySelector('input');list=dlg.querySelector('ul');
      input.addEventListener('input',render);
      dlg.addEventListener('mousedown',function(e){if(e.target===dlg)close()});
      dlg.addEventListener('keydown',function(e){
        if(e.key==='Escape'){e.preventDefault();close()}
        else if(e.key==='ArrowDown'){e.preventDefault();move(1)}
        else if(e.key==='ArrowUp'){e.preventDefault();move(-1)}
        else if(e.key==='Enter'){e.preventDefault();go(list.querySelectorAll('[data-href]')[sel])}
      });
    }
    items=buildItems();
    lastFocus=doc.activeElement;
    dlg.classList.add('open');
    input.value='';render();
    input.focus();
  }
  var btn=doc.getElementById('palette-btn');
  if(btn)btn.addEventListener('click',open);
  addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase();
    var typing=tag==='input'||tag==='textarea'||tag==='select'||e.target.isContentEditable;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();return}
    if(e.key==='/'&&!typing&&(!dlg||!dlg.classList.contains('open'))){e.preventDefault();open()}
    else if(e.key==='Escape'&&dlg.classList.contains('open'))close();
  });
})();

/* ---------- keyboard shortcuts overlay ("?" toggles, Esc closes) ---------- */
(function(){
  var lb=doc.querySelector('.lb'), ovl=null, lastFocus=null;
  var en=document.documentElement.lang==='en';
  var SHORTCUTS= en ? [
    ['?','Open / close shortcut help'],
    ['Esc','Close active dialog'],
    ['T','Toggle dark / light theme'],
    ['G then P','Go to Projects'],
    ['G then A','Go to About'],
    ['G then C','Go to the CV page'],
    ['G then K','Go to the Contact page'],
    ['Ctrl K / /','Search projects and pages'],
    ['','Case-study pages end with a "Next project" pill linking to the following project']
  ] : [
    ['?','Buka / tutup bantuan pintasan'],
    ['Esc','Tutup dialog aktif'],
    ['T','Ganti tema gelap / terang'],
    ['G lalu P','Ke bagian Proyek'],
    ['G lalu A','Ke bagian Tentang'],
    ['G lalu C','Ke halaman CV'],
    ['G lalu K','Ke halaman Kontak'],
    ['Ctrl K / /','Cari proyek dan halaman'],
    ['','Halaman studi kasus diakhiri tombol "Proyek berikutnya" menuju proyek selanjutnya']
  ];
  function build(){
    ovl=doc.createElement('div');
    ovl.className='kbd-ovl';ovl.setAttribute('role','dialog');ovl.setAttribute('aria-modal','true');
    ovl.setAttribute('aria-label',en?'Keyboard shortcuts':'Pintasan papan tombol');
    ovl.innerHTML='<div class="kbd-box"><h2>'+(en?'Keyboard shortcuts':'Pintasan papan tombol')+'</h2><dl>'+
      SHORTCUTS.map(function(s){return '<dt><kbd>'+s[0]+'</kbd></dt><dd>'+s[1]+'</dd>'}).join('')+
      '</dl><button type="button" class="kbd-close" aria-label="Tutup pintasan">×</button></div>';
    doc.body.appendChild(ovl);
    ovl.addEventListener('click',function(e){if(e.target===ovl)toggle(false)});
    ovl.querySelector('.kbd-close').addEventListener('click',function(){toggle(false)});
  }
  function toggle(open){
    if(open&&!ovl)build();
    if(!ovl)return;
    ovl.classList.toggle('open',open);
    if(open){lastFocus=doc.activeElement;ovl.querySelector('.kbd-close').focus()}
    else if(lastFocus)lastFocus.focus();
  }
  var gPending=false;
  addEventListener('keydown',function(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    var tag=(e.target.tagName||'').toLowerCase();
    var typing=tag==='input'||tag==='textarea'||tag==='select'||e.target.isContentEditable;
    if(e.key==='Escape'){if(ovl&&ovl.classList.contains('open'))toggle(false);return}
    if(typing)return;
    if(gPending){
      gPending=false;
      var dest={p:'#projects',a:'#about',c:'cv/index.html',k:'kontak.html'}[e.key.toLowerCase()];
      if(dest){e.preventDefault();
        if(dest[0]==='#'){var el=doc.getElementById(dest.slice(1));if(el){el.scrollIntoView();history.replaceState(null,'',dest)}}
        else location.href=dest;
      }
      return;
    }
    if(e.key==='?'){e.preventDefault();toggle(!(ovl&&ovl.classList.contains('open')))}
    else if(e.key==='t'||e.key==='T'){
      var btn=doc.getElementById('theme-toggle');if(btn)btn.click();
    }
    else if(e.key==='g'||e.key==='G'){gPending=true;setTimeout(function(){gPending=false},1200)}
  });
})();

/* ---------- first-visit shortcut hint pill (localStorage kbdhint; dismiss or 6s auto-fade marks it seen) ---------- */
(function(){
  try{if(localStorage.getItem('kbdhint'))return}catch(_){}
  var en=document.documentElement.lang==='en';
  var pill=doc.createElement('div');
  pill.className='kbd-hint';
  pill.innerHTML='<p><kbd>Ctrl</kbd>+<kbd>K</kbd> '+(en?'to navigate':'navigasi')+' &middot; <kbd>?</kbd> '+(en?'for help':'bantuan')+'</p>'+
    '<button type="button" aria-label="'+(en?'Dismiss shortcut hint':'Tutup petunjuk pintasan')+'">&times;</button>';
  var gone=function(){try{localStorage.setItem('kbdhint','1')}catch(_){}
    pill.classList.add('bye');setTimeout(function(){pill.remove()},350)};
  pill.querySelector('button').addEventListener('click',gone);
  doc.body.appendChild(pill);
  setTimeout(function(){if(pill.isConnected)gone()},6000);
})();

/* ---------- before/after comparison slider ---------- */
[].slice.call(doc.querySelectorAll('.cmp')).forEach(function(fig){
  var range=fig.querySelector('input[type=range]'),top=fig.querySelector('.cmp-top');
  if(!range||!top)return;
  var set=function(v){fig.style.setProperty('--pos',v+'%');top.style.clipPath='inset(0 '+(100-v)+'% 0 0)'};
  range.addEventListener('input',function(){set(range.value)});
  set(range.value);
});

/* ---------- rotating footer tagline (hitokoto-style, from existing site copy; reduced-motion = static first entry) ---------- */
(function(){
  var en=document.documentElement.lang==='en';
  var QUOTES=en?[
    'Same result on every run — measure, record, then decide.',
    'Fewer moving parts, easier to keep.',
    'Lossless is not an assumption — it is a gate that executes.',
    'Measure the ceiling, don\u2019t guess it.'
  ]:[
    'Hasil sama tiap run — ukur, catat, lalu putuskan.',
    'Lebih sedikit bagian bergerak, lebih mudah dipertahankan.',
    'Lossless bukan asumsi, melainkan gerbang yang dieksekusi.',
    'Langit-langit diukur, bukan dikira.'
  ];
  var foot=doc.querySelector('footer.site .wrap');
  if(!foot||foot.querySelector('.quip'))return;
  var q=document.createElement('span');
  q.className='quip';
  q.textContent=QUOTES[0];
  foot.insertBefore(q,foot.firstChild);
  if(reduced||QUOTES.length<2)return;
  var i=0;
  setInterval(function(){
    i=(i+1)%QUOTES.length;
    q.classList.add('swap');
    setTimeout(function(){q.textContent=QUOTES[i];q.classList.remove('swap')},260);
  },7000);
})();

/* ---------- footer year auto-update ---------- */
var y=doc.getElementById('year');if(y&&y.textContent!=String(new Date().getFullYear()))y.textContent=new Date().getFullYear();

/* ---------- PWA: register service worker (https only, once) ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:'){
  addEventListener('load',function(){navigator.serviceWorker.register((location.pathname.replace(/[^/]*$/,''))+'sw.js').catch(function(){})});
}
})();
