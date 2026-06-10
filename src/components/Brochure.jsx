import React, { useEffect, useRef } from 'react';

export const BrochureDownload = () => {
  const holderRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!holderRef.current) return;

    const textEls = Array.from(holderRef.current.querySelectorAll('.reveal-text'));
    
    // Optional: lightweight stagger for siblings
    const applyStagger = (els, base = 70) => {
      els.forEach((el, i) => {
        el.dataset.stagger = "1";
        el.style.setProperty('--stagger', `${i * base}ms`);
      });
    };
    
    // Group consecutive reveal-text siblings for nicer stagger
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

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // If reduced motion, just mark them visible and bail
    if (prefersReduced) {
      textEls.forEach(el => el.classList.add('is-inview'));
      return () => {};
    }

    // Intersection Observer for reveal texts
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          // Unobserve once revealed (one-time animation)
          obs.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      // Reveal a bit before fully on screen for a snappier feel
      rootMargin: '0px 0px -15% 0px',
      threshold: 0.12
    });

    textEls.forEach(t => io.observe(t));

    // Parallax Setup
    const VH = () => window.innerHeight || document.documentElement.clientHeight;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    let height = 0;
    let top = 0;
    let extra = 0;
    let scale = 1.2;

    const measure = () => {
      if (!holderRef.current || !imgRef.current) return;
      const rect = holderRef.current.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset;
      height = rect.height;
      top = rect.top + scrollY;
      scale = parseFloat(imgRef.current.dataset.scale || 1.2);
      extra = (scale - 1) * height;
    };

    measure();
    window.addEventListener('resize', measure, { passive: true });

    // Append to existing window.updateParallax
    const previousUpdateParallax = window.updateParallax;
    window.updateParallax = () => {
      if (previousUpdateParallax) previousUpdateParallax();
      
      if (!imgRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset;
      const vh = VH();

      const start = top - vh;
      const end = top + height;
      const t = clamp((scrollY - start) / (end - start), 0, 1);
      const y = (0.5 - t) * extra;

      imgRef.current.style.setProperty('--s', scale);
      imgRef.current.style.setProperty('--y', `${y}px`);
    };

    return () => {
      window.removeEventListener('resize', measure);
      window.updateParallax = previousUpdateParallax;
      textEls.forEach(t => io.unobserve(t));
      io.disconnect();
    };
  }, []);

  return (
    <section className="section-7">
      <div className="section-7-wrapper container">
        <div className="section-7-holder" ref={holderRef}>
          <picture>
            <img 
              ref={imgRef}
              src="assets/argo/6.webp" 
              alt="Argo luxury brochure" 
              data-scale="1.3" 
            />
          </picture>
          <div className="section-7-text">
            <h3 className="reveal-text mega-title">experience the atmosphere of true freedom.</h3>
            <div className="reveal-text">
              <button className="main-button button-black">
                <a href="">download brochure</a>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};