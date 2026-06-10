import React, { useEffect, useRef } from 'react';

export const ArgoOverview = () => {
  const sectionRef = useRef(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    // --- 1. Reveal Animation Logic ---
    const textEls = Array.from(root.querySelectorAll('.reveal-text'));
    const imageEls = Array.from(root.querySelectorAll('.reveal-image'));
    const targets = [...textEls, ...imageEls];

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyStagger = (els, base = 70) => {
      els.forEach((el, i) => {
        if (!el.matches('.reveal-text')) return;
        el.dataset.stagger = "1";
        el.style.setProperty('--stagger', `${i * base}ms`);
      });
    };

    let group = [];
    const flushGroup = () => { if (group.length) { applyStagger(group); group = []; } };
    textEls.forEach((el, i) => {
      const prev = textEls[i - 1];
      if (prev && prev.parentElement === el.parentElement) {
        group.push(el);
        if (!group.includes(prev)) group.unshift(prev);
      } else {
        flushGroup();
        group = [el];
      }
    });
    flushGroup();

    let io;
    if (prefersReduced) {
      targets.forEach(el => el.classList.add('is-inview'));
    } else if (targets.length) {
      io = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            obs.unobserve(entry.target);
          }
        });
      }, {
        root: null,
        rootMargin: '0px 0px -15% 0px',
        threshold: 0.12
      });
      targets.forEach(t => io.observe(t));
    }

    // --- 2. Image Scaling Parallax Effect ---
    const VH = () => window.innerHeight || document.documentElement.clientHeight;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const parallaxItems = Array.from(root.querySelectorAll('.section-argo-1-right-holder'))
      .map(el => {
        const picture = el.querySelector('picture');
        const img = picture && picture.querySelector('img');
        if (!picture || !img) return null;

        const scale = parseFloat(img.dataset.scale || el.dataset.scale || 1.2);
        return {
          el, img, scale,
          height: 0,
          top: 0,
          extra: 0
        };
      }).filter(Boolean);

    const measureParallax = () => {
      parallaxItems.forEach(it => {
        const rect = it.el.getBoundingClientRect();
        const scrollY = window.scrollY || window.pageYOffset;
        it.height = rect.height;
        it.top = rect.top + scrollY;
        it.extra = (it.scale - 1) * it.height;
      });
    };

    measureParallax();
    const handleResizeMeasure = () => requestAnimationFrame(measureParallax);
    window.addEventListener('resize', handleResizeMeasure, { passive: true });

    // --- Safe Parallax Hook Attachment ---
    const localUpdateParallax = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      const vh = VH();

      parallaxItems.forEach(it => {
        const start = it.top - vh;
        const end = it.top + it.height;
        const t = clamp((scrollY - start) / (end - start), 0, 1);
        const y = (0.5 - t) * it.extra;

        it.img.style.setProperty('--s', it.scale);
        it.img.style.setProperty('--y', `${y}px`);
      });
    };

    if (!window._parallaxFunctions) {
      window._parallaxFunctions = [];
      const originalUpdate = window.updateParallax;
      window.updateParallax = () => {
        if (originalUpdate) originalUpdate();
        window._parallaxFunctions.forEach(fn => fn());
      };
    }
    window._parallaxFunctions.push(localUpdateParallax);

    // --- Cleanup ---
    return () => {
      if (io) {
        io.disconnect();
      }
      window.removeEventListener('resize', handleResizeMeasure);
      
      if (window._parallaxFunctions) {
        window._parallaxFunctions = window._parallaxFunctions.filter(fn => fn !== localUpdateParallax);
      }
    };
  }, []);

  return (
    <section ref={sectionRef} className="section-argo-1 section-argo-2-before">
      <div className="maxw container grid">
        <div className="section-argo-1-left">
          <h2 className="reveal-text">argo – A private World Beyond Expectation</h2>
          <div className="section-argo-1-left-div reveal-text">
            <div>
              <h3>26</h3>
              <span>GUESTS</span>
            </div>
            <div>
              <h3>55</h3>
              <span>METERS</span>
            </div>
            <div>
              <h3>5</h3>
              <span>DECKS</span>
            </div>
            <div>
              <h3>15</h3>
              <span>CREW</span>
            </div>
            <div>
              <h3>48</h3>
              <span>WATER TOYS</span>
            </div>
          </div>
          <p className="reveal-text">
            Thirteen en-suite cabins (11 double, 2 twin), including a master and VIP suite, serve
            as private residential sanctuaries of quiet distinction. From the formal dining salon to the sky lounge and
            fully equipped gym, every space is designed for effortless privacy and connection.<br /><br />
            The exterior reveals a sprawling sun deck that commands its own dedicated level, a feature of unrivaled scale. A wide
            selection of water toys, complemented by a panoramic jacuzzi, sky-bar, and al fresco dining, is the ultimate
            Adriatic stage.
          </p>
          <a href="the-yacht.html" className="click-underline reveal-text">DISCOVER ARGO</a>
        </div>
        <div className="section-argo-1-right">
          <div className="section-argo-1-right-holder reveal-image">
            <picture>
              <img src="assets/argo/4.webp" alt="Argo Yacht Exterior" data-scale="1.3" />
            </picture>
          </div>
        </div>
      </div>
    </section>
  );
};
