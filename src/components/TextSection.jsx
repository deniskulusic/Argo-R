import React, { useEffect, useRef } from 'react';

export const TextSection = ({ className, paragraphText, headingText }) => {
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

    // --- Cleanup ---
    return () => {
      if (io) {
        io.disconnect();
      }
    };
  }, []);

  return (
    <section ref={sectionRef} className={className}>
      <div className="maxw container grid">
        <p className="reveal-text">{paragraphText}</p>
        {headingText && <h5 className="reveal-text">{headingText}</h5>}
      </div>
    </section>
  );
};
