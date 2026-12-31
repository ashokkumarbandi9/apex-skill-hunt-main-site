(() => {
  const one = s => document.querySelector(s);
  // Two identical runs keep the loop continuous. Announce the originals once.
  const companies = one('.company-block');
  const belt = one('.logo-belt');
  const control = one('.logo-control');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const copy = belt.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  function updateLogos(){
    control.hidden = motion.matches;
    companies.classList.toggle('logo-motion', !motion.matches);
    if(motion.matches) copy.remove();
    else belt.append(copy);
  }
  control.addEventListener('click',()=>{
    const paused = companies.classList.toggle('logo-paused');
    control.setAttribute('aria-label',paused ? 'Resume logo animation' : 'Pause logo animation');
  });
  motion.addEventListener('change',updateLogos);
  updateLogos();
  const all = s => Array.from(document.querySelectorAll(s));
  const gallery = one('.classroom-marquee');
  const shots = all('.classroom-shot');
  const count = one('.current-photo');
  const updateCount = () => {
    const value = Math.round(gallery.scrollLeft / gallery.clientWidth) + 1;
    const text = String(value).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0');
    if(count.textContent !== text) count.textContent = text;
  };
  gallery.addEventListener('scroll', updateCount, {passive:true});
  all('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return;
    const target = document.getElementById(link.hash.slice(1));
    if(!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    if(location.hash !== link.hash) history.pushState(null,'',link.hash);
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:'smooth'});
  }));
  const filigree = one('.filigree');
  for(let i=0;i<33;i++){
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', 'M-25 '+(150+i*6)+' C145 '+(680-i*10)+' 401 '+(280-i*10)+' 650 '+(32+i*6));
    filigree.append(path);
  }
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  const stage = one('.stage'), story = one('.story'), lead = one('.lead');
  const kit = one('.kit'), photo = one('.photostage'), tiles = all('.tile');
  const glasses = all('.glass'), labels = all('.label'), caption = one('.capture');
  const shadows = one('.ground'), title = one('.kit h2'), light=one('.light');
  const header = one('header');
  const alpha = (node, value) => node.style.opacity = value;
  const transform = (node, value) => node.style.transform = value;
  const mix = (a,b,t) => a+(b-a)*t;
  const ramp = (p,a,b) => {
    const t = Math.max(0,Math.min(1,(p-a)/(b-a)));
    return t*t*(3-2*t);
  };
  // Only the visible chapter is interactive. A keyboard focus entering the
  // next section is never left in a transparent overlay.
  function active(node, enabled) {
    if(node.inert === enabled) node.inert = !enabled;
  }
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference) and (min-height:561px)', () => {
    document.documentElement.classList.add('moving');
    const bevels = glasses.map(g => Array.from({length:10},(_,i) => {
      const edge = document.createElement('i');
      edge.className = 'edge';
      g.prepend(edge);
      return edge;
    }));
    let w,h,mobile,base,deckY,centerX,openWidth,gap,release,landing,landingY;
    const position = {value:0};
    function measure(){
      w = stage.clientWidth; h = stage.clientHeight;
      mobile = matchMedia('(max-width:760px)').matches;
      const introBottom = one('.intro').offsetTop + one('.intro').offsetHeight;
      const remaining = h - introBottom;
      base = mobile ? Math.min(.69*w, .82*(remaining-16), 420) : Math.min(.355*w,.63*h,600);
      centerX = mobile ? w/2 : w/2 + Math.min(.235*w,370);
      deckY = mobile ? introBottom + remaining*.45 : h*.49;
      shadows.style.top = (deckY + base*.5 - shadows.offsetHeight/2) + 'px';
      openWidth = mobile ? Math.min(.32*w, h*.22) : Math.min(.253*w, h*.49,435);
      gap = mobile ? Math.min(h*.225,w*.49) : Math.min(.305*w,openWidth*1.36);
      landing = mobile ? w*.09 + openWidth/2 : w/2;
      landingY = h*.515;
      release = mobile ? h*3.3 : h*3;
      story.style.height = (h + release) + 'px';
      tiles.forEach((tile,i) => {
        const x = landing+(mobile?0:(i-1)*gap);
        const y = landingY+(mobile?(i-1)*gap:0);
        Object.assign(tile.style,{width:base+'px',left:x-base/2+'px',top:y-base/3+'px'});
        transform(labels[i], mobile ? 'translate('+(base/2+openWidth*.5+w*.045)+'px,'+(base/3)+'px) translateY(-50%)' : 'translateY('+(base/3+openWidth/3+24)+'px)');
        bevels[i].forEach((el,j)=>transform(el, 'translateZ(-'+((j+1)*base*.0023)+'px)'));
      });
      render();
    }
    function render(){
      const p = position.value;
      const open = ramp(p,.02,.405);
      const expand = ramp(p,.585,.905);
      const leave = ramp(p,0,.176);
      const reveal = ramp(p,.295,.41)*(1-ramp(p,.56,.64));
      const zoom = ramp(p,.61,.91);
      alpha(lead,1-leave);
      kit.style.setProperty('--reveal-deck',String(ramp(p,.095,.245)));
      transform(lead, 'translate3d(0,'+(-h*leave*.1)+'px,0)');
      active(lead,p<.14);
      alpha(title,reveal);
      transform(title,'translateY('+(1-reveal)*24+'px)');
      alpha(shadows,1-open);
      transform(light,'translate3d('+(-open*16)+'%,0,0)');
      active(kit,p>.335 && p<.615);
      kit.classList.toggle('ready',!kit.inert);
      const targetWidth = w*1.2;
      const targetHeight = h*1.2;
      const tw = mix(openWidth,targetWidth,zoom);
      const th = mix(openWidth/1.5,targetHeight,zoom);
      const cx = mix(landing,w/2,expand), cy=mix(landingY,h/2,expand);
      const turn = Math.sin(Math.PI*open);
      for(let i=0;i<3;i++){
        const sign = i-1;
        const z = [0,1,-1][i];
        const tx = landing+(mobile?0:sign*gap), ty=landingY+(mobile?sign*gap:0);
        const lift = base*(.177+turn*.18);
        const x = sign ? mix(centerX + z*base*.026,tx,open) + (mobile?0:sign*w*expand*.42) : mix(centerX+base*.026,cx,open);
        const y = sign ? mix(deckY-z*lift,ty,open) + (mobile?sign*h*expand*.42:0) : mix(deckY-lift,cy,open);
        const spin = (1-open)*(-27+z*2)+turn*(sign*23+17);
        const rx = (1-open)*51+turn*9;
        const scale = mix(1,openWidth/base,open);
        const scaleX = sign?scale:mix(scale,tw/base,expand);
        const scaleY = sign?scale:mix(scale,th*1.5/base,expand);
        const g = glasses[i];
        tiles[i].style.zIndex=String(z+2);
        // Local perspective keeps the specular edge stable as the deck moves.
        transform(g, 'translate3d('+(x-tx)+'px,'+(y-ty)+'px,0) perspective('+(base*3.4)+'px) rotateX('+rx+'deg) rotateY('+(-6*(1-open))+'deg) rotateZ('+spin+'deg) scale('+scaleX+','+scaleY+')');
        g.style.setProperty('--shine',(-24+open*75)+'%');
        alpha(labels[i],reveal);
        alpha(tiles[i],1-ramp(p,sign?.625:.605,sign?.725:.66));
      }
      const photoAlpha = ramp(p,.59,.64);
      alpha(photo,photoAlpha);
      active(photo,p>.81);
      const clipY=Math.max(0,cy-th*.5);
      const radius = openWidth*.09*(1-expand);
      photo.style.clipPath='inset('+clipY+'px '+Math.max(0,w-cx-tw/2)+'px '+Math.max(0,h-cy-th/2)+'px '+Math.max(0,cx-tw/2)+'px round '+radius+'px)';
      transform(shots[0].querySelector('img'),'scale('+(1.25-.25*expand)+')');
      const captionIn=ramp(p,.75,.944);
      alpha(caption,captionIn);
      transform(caption,'translateY('+(1-captionIn)*h*.135+'px)');
    }
    measure();
    gsap.to(position,{
      value:1,ease:'none',onUpdate:render,
      scrollTrigger:{trigger:story,start:()=> 'top '+header.offsetHeight+'px',
        end:()=>'+='+release,scrub:.38,onRefreshInit:measure}
    });
    const lessons = all('.lesson');
    all('.window img').forEach((image,i)=>{
      const trigger = lessons[i];
      gsap.fromTo(image,{scale:1.17},{scale:1,ease:'none',
        scrollTrigger:{trigger,start:'top bottom',end:'bottom top',scrub:.4}});
      if(i) gsap.to(image,{opacity:1,ease:'none',
        scrollTrigger:{trigger,start:'top 85%',end:'top 59%',scrub:.3}});
    });
    all('.lesson,.company-block,.closing .container').forEach(el=>{
      gsap.from(el,{y:46,opacity:.18,ease:'none',scrollTrigger:{trigger:el,start:'top 98%',end:'top 73%',scrub:.28}});
    });
    document.fonts.ready.then(()=>ScrollTrigger.refresh());
    return () => {
      document.documentElement.classList.remove('moving');
      bevels.flat().forEach(e=>e.remove());
      [kit,lead,photo].forEach(n=>active(n,true));
      [story,title,caption,lead,kit,photo,shadows,light,...tiles,...glasses,...labels,shots[0].querySelector('img')].forEach(n=>n.removeAttribute('style'));
      kit.classList.remove('ready');
    };
  });
})();
