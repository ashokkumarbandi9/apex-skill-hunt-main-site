// Scroll-linked presentation only. Navigation, form and galleries run in script.js.
(() => {
  const {gsap, ScrollTrigger} = window;
  if (!gsap || !ScrollTrigger || !('IntersectionObserver' in window)) return;
  gsap.registerPlugin(ScrollTrigger);
  const one = selector => document.querySelector(selector);
  const media = gsap.matchMedia();

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const root = document.documentElement;
    root.classList.add('depth');
    const showcase = one('.showcase');
    const stage = one('.gyroscope');
    const cleanup = [];
    if (showcase) {
      // Keep the foreground controls on the photo while the two planes separate.
      gsap.set('.stack, .backplate', {transformPerspective: 1100});
      const hero = gsap.timeline({
        defaults: {ease: 'none', duration: 1},
        scrollTrigger: {
          trigger: showcase, start: 'top 18%', end: 'bottom top',
          scrub: 0.48, invalidateOnRefresh: true
        }
      });
      hero.to('.stack', {rotationX: 24, rotationY: -24, rotation: 11,
          z: -110, yPercent: 13, '--glint': '0%'}, 0)
        .to('.backplate', {rotation: -29, rotationY: 32, rotationX: -14,
          yPercent: 7, xPercent: -3, z: -190}, 0)
        .to('.orbit', {rotation: 32, rotationX: 56, scale: 1.14}, 0)
        .to('.quick', {yPercent: -85, rotation: -9, z: 55}, 0)
        .to('.code', {yPercent: 40, rotation: -48, z: 80}, 0)
        .to('.spark', {rotation: 130, yPercent: 52}, 0);

      // Use the camera plane for pointer input so it does not fight scroll transforms.
      if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
        const x = gsap.quickTo(showcase, 'rotationX', {duration:.65, ease:'power3.out'});
        const y = gsap.quickTo(showcase, 'rotationY', {duration:.65, ease:'power3.out'});
        const move = event => {
          const rect = showcase.getBoundingClientRect();
          x(8 * (.5 - (event.clientY - rect.top) / rect.height));
          y(11 * ((event.clientX - rect.left) / rect.width - .5));
        };
        const reset = () => { x(0); y(0); };
        showcase.addEventListener('pointermove', move);
        showcase.addEventListener('pointerleave', reset);
        cleanup.push(() => {
          showcase.removeEventListener('pointermove', move);
          showcase.removeEventListener('pointerleave', reset);
        });
      }
    }

    const cards = gsap.utils.toArray('.service, .benefit-card, .team-card, .journey-step, .pop');
    cards.forEach((card, i) => {
      card.classList.remove('waiting');
      // Anchor on the untransformed grid so returning up the page follows the same path.
      gsap.fromTo(card, {
        transformPerspective: 1450, rotationX: -26, rotationY: i % 2 ? -9 : 9, z: -150,
        transformOrigin: '50% 100%', opacity: .45
      }, {
        rotationX: 0, rotationY: 0, z: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: {
          trigger: card.parentElement,
          start: () => 'top+=' + card.offsetTop + ' 102%',
          end: () => 'top+=' + card.offsetTop + ' 63%',
          scrub: .36, invalidateOnRefresh: true
        }
      });
    });

    const gallery = one('.classroom-marquee');
    if (gallery) {
      const photos = gsap.utils.toArray('.classroom-shot');
      gsap.fromTo('.marquee-track', {
        transformPerspective: 1300, rotationX: 35, transformOrigin: '50vw 100%'
      }, {
        rotationX: 0, ease: 'none',
        scrollTrigger: {trigger: gallery, start:'top bottom', end:'top 45%', scrub:.5}
      });
      // Aim the side photos toward the center as visitors swipe in either direction.
      const curve = () => {
        const center = gallery.scrollLeft + gallery.clientWidth / 2;
        photos.forEach(photo => {
          const delta = (photo.offsetLeft + photo.offsetWidth / 2 - center) / gallery.clientWidth;
          const tilt = gsap.utils.clamp(-1, 1, delta);
          gsap.set(photo, {transformPerspective: 1000, rotationY: -tilt * 21,
            scale: 1 - Math.abs(tilt) * .075});
        });
      };
      let frame;
      function draw() { cancelAnimationFrame(frame); frame = requestAnimationFrame(curve); }
      gallery.addEventListener('scroll', draw, {passive:true});
      window.addEventListener('resize', draw);
      curve();
      cleanup.push(() => {
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', draw);
        gallery.removeEventListener('scroll', draw);
        photos.forEach(photo => photo.style.removeProperty('transform'));
      });
    }

    if (stage) cleanup.push(animateRings(stage));
    return () => {
      root.classList.remove('depth');
      cleanup.forEach(fn => fn());
    };
  });

  function animateRings(stage) {
    const rings = stage.querySelector('.rings');
    const canvas = stage.querySelector('canvas');
    const progress = {value: 0};
    let active = true, model;
    function paint() {
      const t = progress.value;
      if (model) model.render(t);
      else rings.style.setProperty('--angle', (28 + t * 300) + 'deg');
    }
    gsap.to(progress, {
      value: 1, ease: 'none', onUpdate: paint,
      scrollTrigger: {
        trigger: '.journey-grid', start: 'top 75%', end: 'bottom 18%', scrub: .45
      }
    });
    // Load the renderer only near the section. The CSS rings work without WebGL.
    async function load() {
      if (!window.WebGL2RenderingContext) return;
      try {
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
        if (!active) return;
        const context = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
        if (!context) return;
        model = createInstrument(THREE, canvas, context);
        paint();
        rings.hidden = true;
      } catch {
        fallback();
      }
    }
    function fallback() {
      rings.hidden = false;
      model?.dispose();
      model = null;
      paint();
    }
    canvas.addEventListener('webglcontextlost', fallback);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, {rootMargin:'750px'});
    observer.observe(stage);
    return () => {
      active = false;
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', fallback);
      fallback();
      rings.style.removeProperty('--angle');
    };
  }

  // Three concentric, bevelled metal bands. A procedural studio reflection keeps the
  // polished edges lit as the gimbals turn without a texture download or idle render loop.
  function createInstrument(T, canvas, context) {
    const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true});
    renderer.setSize(640, 640, false);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 1, .1, 24);
    camera.position.z = 8;
    const material = new T.ShaderMaterial({
      vertexShader: `
        varying vec3 n;
        varying vec3 eye;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.);
          eye = -view.xyz;
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec3 n;
        varying vec3 eye;
        void main() {
          vec3 N = normalize(n);
          vec3 V = normalize(eye);
          vec3 r = reflect(-V, N);
          float soft = .5 + .5*sin(6.*r.y + 3.*r.x);
          float strip = pow(abs(sin(5.*r.x - 3.*r.y + 2.*r.z)), 14.);
          float rim = pow(1. - max(dot(N,V),0.), 3.);
          float light = .18 + .48*soft + .36*strip + .48*rim + .18*max(N.y,0.);
          gl_FragColor = vec4(vec3(.95,.975,1.) * light, 1.);
        }`
    });
    const bands = [1.98, 1.65, 1.32].map(radius => {
      const profile = [[-.085,-.06],[-.055,-.095],[.055,-.095],[.085,-.06],
        [.085,.06],[.055,.095],[-.055,.095],[-.085,.06],[-.085,-.06]];
      const geometry = new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(radius+x,y)), 144);
      geometry.rotateX(Math.PI / 2);
      const mesh = new T.Mesh(geometry, material);
      scene.add(mesh);
      return mesh;
    });
    return {
      render(t) {
        const phase = t * Math.PI * 2;
        bands.forEach((band, i) => {
          const angle = phase * (1 + .28*i) + i*2.1;
          band.rotation.set(.84*Math.sin(angle), .88*Math.cos(angle), angle*.7, 'ZXY');
        });
        renderer.render(scene, camera);
      },
      dispose() {
        bands.forEach(band => band.geometry.dispose());
        material.dispose();
        renderer.dispose();
      }
    };
  }
})();
