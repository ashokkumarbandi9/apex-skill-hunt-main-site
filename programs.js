(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  const root = document.getElementById('services');
  const view = root.querySelector('.program-view');
  const header = document.querySelector('header');
  const buttons = [...root.querySelectorAll('.program-picker button')];
  const scenes = [...root.querySelectorAll('.program')].map(article => ({
    article,
    name: article.querySelector('.program-name'),
    lines: [...article.querySelectorAll('.line span')],
    detail: article.querySelector('.program-details'),
    art: article.querySelector('.program-art'),
    frame: article.querySelector('.program-photo'),
    photo: article.querySelector('img')
  }));
  const last = scenes.length - 1;
  const end = last + .7;
  const ease = (time, start, finish) => {
    const t = Math.max(0,Math.min(1,(time-start)/(finish-start)));
    return t*t*(3-2*t);
  };

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-height:561px)', () => {
    root.classList.add('is-sequence');
    root.style.setProperty('--track', 'calc((100svh - var(--bar)) * '+(1+end*1.14)+')');
    const clock = {time:0};
    let index = -1;
    function draw(){
      const time = clock.time;
      const selected = Math.min(last,Math.floor(time+.155));
      if(selected!==index) {
        index = selected;
        buttons.forEach((button,i)=>{
          button.setAttribute('aria-pressed',String(i===index));
          scenes[i].article.inert = i!==index;
        });
      }
      scenes.forEach(({article,name,lines,detail,art,frame,photo},i)=>{
        const t = time-i;
        if(t<-.435 || t>1.125){
          if(article.style.visibility!=='hidden') article.style.visibility='hidden';
          return;
        }
        article.style.visibility='visible';

        // Two neighbouring photographs share a moving edge. The window slides
        // faster than its contents, so the subject stays in view as it passes.
        const entering = i ? 1-ease(t,-.43,.12) : 0;
        const leaving = i===last ? 0 : ease(t,.57,1.12);
        const offset = entering-leaving;
        const open = ease(t,.015,.48);
        const zoom = 1+.22*(1-open)+.055*leaving;
        if(i===0) frame.style.clipPath = 'ellipse('+(64+57*open)+'% '+(70+46*open)+'% at 100% 50%)';
        frame.style.transform = 'translate3d('+(offset*100)+'%,0,0)';
        photo.style.transform = 'translate3d('+(-offset*67)+'%,0,0) scale('+zoom+')';

        // Move each line through its own baseline, with a small stagger.
        lines.forEach((line,n)=>{
          const delay = n*.038;
          const incoming = i ? 1-ease(t,-.235+delay,-.065+delay) : 0;
          const outgoing = i===last ? 0 : ease(t,.595+delay,.765+delay);
          line.style.transform = 'translate3d(0,'+((incoming-outgoing)*24)+'%,0)';
          line.style.opacity = 1-incoming-outgoing;
        });
        const incoming = i ? 1-ease(t,-.187,-.015) : 0;
        const outgoing = i===last ? 0 : ease(t,.645,.813);
        detail.style.opacity = 1-incoming-outgoing;
        detail.style.transform = 'translate3d(0,'+((incoming-outgoing)*19)+'%,0)';
        name.style.setProperty('--counter-alpha',String(1-incoming-outgoing));
      });
    }
    draw();
    const tween = gsap.to(clock,{
      time:end,ease:'none',onUpdate:draw,
      scrollTrigger:{id:'programs',trigger:root,start:()=> 'top '+header.offsetHeight+'px',
        end:()=>'+='+(root.offsetHeight-view.offsetHeight),scrub:.38}
    });
    const controller = new AbortController();
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{
      const track = tween.scrollTrigger;
      const destination = track.start+(track.end-track.start)*(i+.51)/end;
      window.scrollTo({top:destination,behavior:'instant'});
      ScrollTrigger.update();
      track.getTween()?.progress(1);
    },{signal:controller.signal}));
    return ()=>{
      controller.abort();
      root.classList.remove('is-sequence');
      root.style.removeProperty('--track');
      buttons.forEach(b=>b.removeAttribute('aria-pressed'));
      scenes.forEach(({article,name,lines,detail,art,frame,photo})=>{
        article.inert=false;
        [article,name,...lines,detail,art,frame,photo].forEach(el=>el.removeAttribute('style'));
      });
    };
  });
})();
