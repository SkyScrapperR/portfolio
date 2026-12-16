// Portfolio interactions: theme accent ripple skipped; only what's needed.
(function(){
  // mark active nav link
  var here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav a').forEach(function(a){
    var href = a.getAttribute('href');
    if ((here === '' && href === 'index.html') || href === here) a.classList.add('on');
  });
  // reveal cards on scroll
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.style.opacity=1; e.target.style.transform='none'; io.unobserve(e.target);} });
  },{threshold:.08});
  document.querySelectorAll('.card').forEach(function(c){
    c.style.opacity=0; c.style.transform='translateY(14px)'; c.style.transition='opacity .45s ease,transform .45s ease';
    io.observe(c);
  });
})();
