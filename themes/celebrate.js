// The canvas never receives pointer events. Remove all work and UI when the theme ends.
export function celebrate(host) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) return () => {};
  canvas.className = 'holiday-sky';
  canvas.setAttribute('aria-hidden','true');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'holiday-playback';
  host.append(canvas,toggle);
  let paused = motion.matches;
  try { paused ||= localStorage.getItem('apex-festive-motion') === 'off'; } catch {}
  let w=0, h=0, frame=0, last=0, time=0, next=.25;
  const rand = (a,b) => a+Math.random()*(b-a);
  const flakes = Array.from({length:92},()=>({
    u:Math.random(), v:Math.random(), size:rand(.75,2.6), phase:rand(0,6.28)
  }));
  const sparks = [];
  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    const d = Math.min(devicePixelRatio,1.5);
    canvas.width = Math.round(w*d);
    canvas.height = Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
  }
  function burst() {
    const x = w*(w>760 ? rand(.58,.93) : rand(.12,.88));
    const y = h*(w>760 ? rand(.18,.4) : rand(.59,.81));
    const hue = ['#fff1a6','#ff8a71','#98ffe4','#ffca67'][Math.floor(Math.random()*4)];
    for(let i=0;i<68;i++) {
      const a = i*2.4, speed=rand(.35,1)*Math.min(w*.38,210);
      sparks.push({x,y,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,
        age:0, life:rand(.8,1.6), hue:i%3?hue:'#fff6d2'});
    }
  }
  function paint(now) {
    frame=requestAnimationFrame(paint);
    if(now-last<32) return;
    const dt = Math.min(.07,(now-last)/1000);
    last=now; time+=dt;
    ctx.clearRect(0,0,w,h);
    if(time>=next) {
      if(window.scrollY<h*.6) burst();
      next=time+rand(2.1,3.4);
    }
    for(let i=sparks.length-1;i>=0;i--) {
      const s=sparks[i];
      s.age+=dt;
      if(s.age>s.life) {sparks.splice(i,1);continue}
      ctx.globalAlpha=.91*(1-s.age/s.life);
      ctx.strokeStyle=s.hue;
      ctx.lineWidth=1.8;
      ctx.beginPath();
      ctx.moveTo(s.x-s.dx*.065,s.y-s.dy*.065);
      s.x+=s.dx*dt; s.y+=s.dy*dt;
      s.dx*=Math.exp(-1.25*dt); s.dy=s.dy*Math.exp(-1.25*dt)+68*dt;
      ctx.lineTo(s.x,s.y);ctx.stroke();
    }
    ctx.fillStyle='#fffdf5';
    const count=Math.min(flakes.length,Math.ceil(w/10));
    for(let i=0;i<count;i++) {
      const f=flakes[i];
      f.v=(f.v+dt*(16+f.size*13)/h)%1;
      const x=f.u*w+Math.sin(f.phase+time*.7)*16, y=f.v*h;
      ctx.globalAlpha=.32+.38*f.size/2.6;
      ctx.beginPath();ctx.arc(x,y,f.size,0,Math.PI*2);ctx.fill();
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    canvas.hidden=paused;
    toggle.setAttribute('aria-label',paused?'Play snow and fireworks':'Pause snow and fireworks');
    toggle.title=toggle.getAttribute('aria-label');
    toggle.dataset.paused=String(paused);
    if(!paused && !document.hidden) frame=requestAnimationFrame(paint);
  }
  function preference() { if(motion.matches) {paused=true;update()} }
  toggle.onclick=()=>{
    paused=!paused;
    try {localStorage.setItem('apex-festive-motion',paused?'off':'on')} catch {}
    update();
  };
  resize();update();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',preference);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    document.removeEventListener('visibilitychange',update);
    motion.removeEventListener('change',preference);
    toggle.remove();canvas.remove();
  };
}
