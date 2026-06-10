import React, { useEffect, useRef } from 'react';

export const InfoSections = () => {
  const section1Ref = useRef(null);
  const section2Ref = useRef(null);
  const section3Ref = useRef(null);
  const section4Ref = useRef(null);

  useEffect(() => {
    const roots = [
      section1Ref.current,
      section2Ref.current,
      section3Ref.current,
      section4Ref.current
    ].filter(Boolean);

    if (!roots.length) return;

    // --- 1. Reveal Animation Logic ---
    const textEls = roots.flatMap(root => Array.from(root.querySelectorAll('.reveal-text')));
    const imageEls = roots.flatMap(root => Array.from(root.querySelectorAll('.reveal-image')));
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

    const parallaxItems = roots.flatMap(root => 
      Array.from(root.querySelectorAll('.section-argo-1-right-holder, .section-argo-2-img'))
    ).map(el => {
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

    // Store existing updateParallax so we don't destroy other components' hooks
    const originalUpdateParallax = window.updateParallax;

    // --- 3. Section Argo 2 Specific Parallax Translation Setup ---
    const SectionArgo2 = section3Ref.current?.querySelector('.section-argo-2-img');
    let SectionArgo2FromTop = SectionArgo2 ? window.scrollY + SectionArgo2.getBoundingClientRect().top : 0;
    
    const maxW = 1920;
    const minW = 850;
    let responsiveScale = 1;

    const calcResponsiveScale = () => {
      if (window.innerWidth >= maxW) {
        responsiveScale = 1;
      } else if (window.innerWidth <= minW) {
        responsiveScale = 0.5;
      } else {
        const percentage = (window.innerWidth - minW) / (maxW - minW);
        responsiveScale = 0.5 + (percentage * 0.5);
      }
    };
    calcResponsiveScale();

    const handleResizeArgo2 = () => {
      calcResponsiveScale();
      if (SectionArgo2) SectionArgo2FromTop = window.scrollY + SectionArgo2.getBoundingClientRect().top;
    };
    window.addEventListener('resize', handleResizeArgo2);

    window.updateParallax = () => {
      if (originalUpdateParallax) originalUpdateParallax();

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

      if (SectionArgo2) {
        const translation = -0.1 * responsiveScale * (SectionArgo2FromTop - scrollY);
        SectionArgo2.style.transform = `translateY(${translation}px)`;
      }
    };

    // --- Cleanup ---
    return () => {
      if (io) {
        io.disconnect();
      }
      window.removeEventListener('resize', handleResizeMeasure);
      window.removeEventListener('resize', handleResizeArgo2);

      if (originalUpdateParallax) {
        window.updateParallax = originalUpdateParallax;
      } else {
        delete window.updateParallax;
      }
    };
  }, []);

  return (
    <>
      <section ref={section1Ref} className="section-2-argo first-section">
        <div className="maxw container grid">
          <p className="reveal-text">
            Argo is a sanctuary of refined living, a five-star floating resort masterfully crafted
            for the world’s most discerning travelers. Across five expansive decks, this custom-built 55m masterpiece
            welcomes 26 guests into a world of curated elegance. Here, a dedicated 15-member crew anticipates every
            desire, inviting you into rhythms of ease.
          </p>
          <h5 className="reveal-text">"Beyond the horizon. Beyond compare. The Argo experience."</h5>
        </div>
      </section>

      <section ref={section2Ref} className="section-argo-1 section-argo-2-before">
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

      <section ref={section3Ref} className="section-argo-2">
        <div className="maxw container grid">
          <div className="section-argo-2-img reveal-image">
            <picture>
              <img src="assets/argo/1.webp" alt="Argo luxury experience" />
            </picture>
          </div>

          <div className="section-argo-2-div">
            <h2 className="reveal-text">discover argo</h2>
          </div>
          <p className="reveal-text">
            Step into a visual narrative of life aboard Argo. Through these frames, the spirit of
            discovering Croatia is revealed, from sun-drenched mornings of yoga on the sun deck to afternoons of
            restorative massage.
            <br /><br />
            Witness a world where grand-scale adventure meets a quiet retreat. Whether playing golf toward the horizon or
            jet-skiing the sapphire waters, every moment is an invitation to unscripted prestige.
          </p>

          <a href="the-yacht.html#video" className="section-argo-3-element reveal-text">
            <h5>check our</h5>
            <h3>VIDEO</h3>
            <span className="section-argo-3-square">
              <svg className="floating" width="29" height="37" viewBox="0 0 29 37" fill="none"
                xmlns="http://www.w3.org/2000/svg">
                <path d="M10.4302 10.8652L18.1225 18.3588L10.4302 26.0512" strokeWidth="1.5"></path>
              </svg>
            </span>
          </a>
          <a href="the-yacht.html#gallery" className="section-argo-3-element reveal-text section-argo-3-element-second">
            <h5>see our </h5>
            <h3>GALLERY</h3>
            <span className="section-argo-3-square">
              <svg className="floating" width="29" height="37" viewBox="0 0 29 37" fill="none"
                xmlns="http://www.w3.org/2000/svg">
                <path d="M10.4302 10.8652L18.1225 18.3588L10.4302 26.0512" strokeWidth="1.5"></path>
              </svg>
            </span>
          </a>
        </div>
      </section>

      <section ref={section4Ref} className="section-2-argo">
        <div className="maxw container grid">
          <p className="reveal-text">
            Argo is the master key to the Adriatic’s legendary shores, unlocking hidden coves and
            iconic island towns with unrivaled grace. This voyage is a seamless blend of discovery and artistry, where our
            private chef transforms the local harvest into a bespoke culinary narrative, perfectly paired with the
            region’s finest vintages.
          </p>
          <h5 className="reveal-text">There is yachting. Then there is Argo.</h5>
        </div>
      </section>
    </>
  );
};