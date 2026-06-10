import React, { useRef, useEffect } from 'react';

const toPx = (val) => {
  if (typeof val !== 'string') return Number(val) || 0;
  if (val.endsWith('vh')) return (parseFloat(val) / 100) * window.innerHeight;
  if (val.endsWith('vw')) return (parseFloat(val) / 100) * window.innerWidth;
  if (val.endsWith('px')) return parseFloat(val);
  return parseFloat(val) || 0;
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function splitIntoLines(blockEl) {
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeValue.replace(/\s/g, '').length
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    }
  });

  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  const seg = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

  textNodes.forEach((tn) => {
    const src = tn.nodeValue;
    let pieces = src.split(/(\s+)/).filter(s => s.length > 0);

    if (pieces.length === 1) {
      pieces = seg
        ? Array.from(seg.segment(src), s => s.segment)
        : Array.from(src);
    }

    const frag = document.createDocumentFragment();
    pieces.forEach((part) => {
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement('span');
        span.className = 'word-token';
        span.style.display = 'inline-block';
        span.textContent = part;
        frag.appendChild(span);
      }
    });
    tn.parentNode.replaceChild(frag, tn);
  });

  const tokens = Array.from(blockEl.querySelectorAll('.word-token'));
  if (!tokens.length) return;

  const lines = [];
  let currentTop = null;
  let group = [];

  tokens.forEach((tok) => {
    const top = Math.round(tok.getBoundingClientRect().top);
    if (currentTop === null || Math.abs(top - currentTop) <= 1) {
      currentTop = (currentTop === null) ? top : currentTop;
      group.push(tok);
    } else {
      lines.push(group);
      group = [tok];
      currentTop = top;
    }
  });
  if (group.length) lines.push(group);

  const wrapper = document.createElement('div');
  wrapper.className = 'line-block';
  lines.forEach((arr) => {
    const line = document.createElement('span');
    line.className = 'line-a';
    const inner = document.createElement('span');
    inner.className = 'line-inner';
    arr.forEach((tok) => inner.appendChild(tok));
    line.appendChild(inner);
    wrapper.appendChild(line);
  });

  blockEl.innerHTML = '';
  blockEl.appendChild(wrapper);
}

function buildLeftPerLineFromSlide(slideEl) {
  const wrap = document.createElement('div');
  const src = slideEl.querySelector('.slide-text');
  wrap.innerHTML = src ? src.innerHTML : '';
  wrap.querySelectorAll('h4, h3, p').forEach(splitIntoLines);
  return wrap;
}

function swapLeftTextPerLine(container, slideEl) {
  if (!container) return;
  const current = container.lastElementChild;
  const nextEl = buildLeftPerLineFromSlide(slideEl);

  const h = container.offsetHeight;
  if (h > 0) container.style.minHeight = h + 'px';

  nextEl.querySelectorAll('.line-a').forEach((line) => line.classList.add('line-enter'));
  container.appendChild(nextEl);
  nextEl.offsetHeight; // force reflow

  if (current) {
    current.querySelectorAll('.line-a').forEach((line) => line.classList.add('line-exit'));
    current.offsetHeight;
    current.classList.add('line-exit-active');
    current.querySelectorAll('.line-a').forEach((line) => line.classList.add('line-exit-active'));
  }

  nextEl.querySelectorAll('.line-a').forEach((line) => {
    line.classList.add('line-enter-active');
  });

  const lastIncoming = nextEl.querySelector('.line-a:last-child .line-inner') || nextEl;
  if (lastIncoming) {
    lastIncoming.addEventListener('transitionend', () => {
      if (current) current.remove();
      nextEl.querySelectorAll('.line-a').forEach((line) => {
        line.classList.remove('line-enter', 'line-enter-active');
      });
      container.style.minHeight = '';
    }, { once: true });
  } else {
    if (current) current.remove();
    container.style.minHeight = '';
  }
}

function swapLeftImageWipe(slideEl, leftHold) {
  if (!leftHold) return;

  let pic = slideEl.querySelector('.slide-left-picture');
  if (!pic) pic = slideEl.querySelector('.slide-picture');

  const nextHTML = pic ? pic.innerHTML : '';
  if (!nextHTML) return;

  const overlay = document.createElement('div');
  overlay.className = 'wipe-layer wipe-enter';
  overlay.innerHTML = nextHTML;

  leftHold.appendChild(overlay);
  overlay.offsetHeight;
  overlay.classList.add('wipe-enter-active');

  overlay.addEventListener('transitionend', () => {
    leftHold.innerHTML = '';
    const stable = document.createElement('div');
    stable.className = 'fit';
    stable.innerHTML = nextHTML;
    leftHold.appendChild(stable);
  }, { once: true });
}

function swapNumber(numWrap, newStr) {
  if (!numWrap) return;
  
  const oldSpans = Array.from(numWrap.querySelectorAll('.num-swap'));
  
  const nextNum = document.createElement('span');
  nextNum.className = 'section-2-numbers-current num-swap num-enter from-top';
  nextNum.textContent = newStr;
  numWrap.appendChild(nextNum);
  nextNum.offsetHeight; // Force reflow
  nextNum.classList.add('num-enter-active');
  
  oldSpans.forEach(span => {
    span.classList.add('num-exit', 'to-bottom', 'num-exit-active');
  });

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    nextNum.classList.remove('from-top', 'num-enter', 'num-enter-active');
    oldSpans.forEach(span => {
      if (span && span.parentNode) span.remove();
    });
  };

  nextNum.addEventListener('transitionend', cleanup, { once: true });
  // Fallback in case transitionend fails to fire
  setTimeout(cleanup, 1000);
}

function setProgressBar(progressEl, index, total) {
  if (!progressEl || !total) return;
  const progress = ((index + 1) / total) * 100;
  progressEl.style.setProperty('--progress', `${progress}%`);
}

export const MainSlider = () => {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const frameRef = useRef(null);
  const leftWrapperRef = useRef(null); // acts as 'video' too
  const rightWrapperRef = useRef(null);
  const leftHoldRef = useRef(null);
  const rightUpRef = useRef(null);
  const prevBtnRef = useRef(null);
  const nextBtnRef = useRef(null);
  const rightDownRef = useRef(null);
  const thumbViewportRef = useRef(null);
  const thumbTrackRef = useRef(null);
  const numWrapRef = useRef(null);
  const progressElRef = useRef(null);
  const numAllElRef = useRef(null);
  const rightDownGridRef = useRef(null);
  const leftBoxRef = useRef(null);
  const slidesRef = useRef(null);
  const buttonsSliderRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const frame = frameRef.current;
    const video = leftWrapperRef.current;

    if (!section || !frame) return;

    // --- 1. GROW SECTION LOGIC ---
    const startScale = parseFloat(section.dataset.growStart || 0.7);
    const endScale = parseFloat(section.dataset.growEnd || 1.0);
    const vStart = parseFloat(section.dataset.videoStart ?? startScale);
    const vEnd = parseFloat(section.dataset.videoEnd ?? endScale);
    const vCurve = parseFloat(section.dataset.videoCurve || 1);

    let growDistance = toPx(section.dataset.growDistance || '120vh');
    let holdPx = toPx(section.dataset.growHold || '20vh');

    const recomputeDistances = () => {
      growDistance = toPx(section.dataset.growDistance || '120vh');
      holdPx = toPx(section.dataset.growHold || '20vh');
      section.style.setProperty('--grow-distance', `${growDistance}px`);
      section.style.setProperty('--grow-hold', `${holdPx}px`);
      section.style.height = `calc(100vh + ${growDistance}px + ${holdPx}px)`;
    };
    
    recomputeDistances();

    const updateGrow = () => {
      const rect = section.getBoundingClientRect();
      const p = clamp((-rect.top) / growDistance, 0, 1);

      const frameScale = lerp(startScale, endScale, p);
      frame.style.transform = `scale(${frameScale})`;

      if (frameScale >= 1) {
        if (rightDownGridRef.current) rightDownGridRef.current.classList.add('overlay-text-active');
        if (rightUpRef.current) rightUpRef.current.classList.add('overlay-text-active-2');
        if (rightDownRef.current) rightDownRef.current.classList.add('overlay-text-active');
        if (buttonsSliderRef.current) buttonsSliderRef.current.classList.add('overlay-text-active');
      }

      const pv = Math.pow(p, vCurve);
      const videoScale = lerp(vStart, vEnd, clamp(pv, 0, 1));
      if (video) video.style.transform = `scale(${videoScale})`;
    };
    
    updateGrow();

    let lenisInterval;
    const attachLenis = () => {
      if (window.__lenis) {
        window.__lenis.on('scroll', updateGrow);
        clearInterval(lenisInterval);
      }
    };

    if (window.__lenis) {
      window.__lenis.on('scroll', updateGrow);
    } else {
      lenisInterval = setInterval(attachLenis, 50);
    }

    // Fallback for native scrolling
    window.addEventListener('scroll', updateGrow, { passive: true });

    // --- 2. SLIDER LOGIC ---
    const prevBtn = prevBtnRef.current;
    const nextBtn = nextBtnRef.current;
    const leftBox = leftBoxRef.current;
    const leftHold = leftHoldRef.current;
    const leftWrapper = leftWrapperRef.current;
    const rightWrapper = rightWrapperRef.current;
    const rightUp = rightUpRef.current;
    const numWrap = numWrapRef.current;
    const numAllEl = numAllElRef.current;
    const progressEl = progressElRef.current;
    const thumbViewport = thumbViewportRef.current;
    const thumbTrack = thumbTrackRef.current;
    const slideEls = Array.from(slidesRef.current.querySelectorAll('.slide'));

    if (numAllEl) numAllEl.textContent = String(slideEls.length).padStart(2, '0');

    let currentIndex = 0;
    let isAnimating = false;
    const COOLDOWN_MS = 800;

    function startCooldown() {
      isAnimating = true;
      setTimeout(() => { isAnimating = false; }, COOLDOWN_MS);
    }
    
    const sectionImageUrls = slideEls.map(slide => {
      const pic = slide.querySelector('.slide-picture img');
      return pic ? pic.src : '';
    }).filter(url => url !== '');

    const getVisualIndex = () => {
      const total = slideEls.length;
      return (currentIndex - 1 + total) % total;
    };

    const triggerGallery = () => {
      if (typeof window.openGlobalGallery === 'function') {
        window.openGlobalGallery(sectionImageUrls, getVisualIndex());
      }
    };
    
    if (leftWrapper) {
      leftWrapper.style.cursor = 'zoom-in';
      leftWrapper.addEventListener('click', triggerGallery);
    }

    const handleRightWrapperClick = (e) => {
      if (e.target.closest('.section-2-right-up')) return;
      if (e.target.closest('a')) return;
      triggerGallery();
    };

    if (rightWrapper) {
      rightWrapper.style.cursor = 'zoom-in';
      if (rightUp) rightUp.style.cursor = 'default';
      rightWrapper.addEventListener('click', handleRightWrapperClick);
    }

    const thumbCards = [];
    if (thumbViewport && thumbTrack) {
      thumbTrack.innerHTML = '';
      slideEls.forEach((slideEl, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'thumb-card';
        const pic = slideEl.querySelector('.slide-picture picture, .slide-picture img');
        if (pic) card.appendChild(pic.cloneNode(true));
        const rotatedIndex = (idx + 1) % slideEls.length;
        const labelP = slideEls[rotatedIndex].querySelector('.slide-text p');
        const label = document.createElement('div');
        label.className = 'thumb-label';
        label.textContent = labelP ? labelP.textContent.trim() : "";
        card.appendChild(label);
        card.addEventListener('click', (e) => {
          e.stopPropagation();
          if (isAnimating) return;
          startCooldown();
          goTo(idx + 1);
        });
        thumbTrack.appendChild(card);
        thumbCards.push(card);
      });
    }

    function updateThumbPosition(index) {
      if (!thumbViewport || !thumbTrack || !thumbCards.length) return;
      thumbCards.forEach((c, i) => c.classList.toggle('is-active', i === index));
      const trackWidth = thumbTrack.scrollWidth;
      const viewportWidth = thumbViewport.clientWidth;
      const activeCard = thumbCards[index];
      let targetX = -activeCard.offsetLeft;
      const maxScroll = Math.max(0, trackWidth - viewportWidth);
      if (targetX < -maxScroll) targetX = -maxScroll;
      if (targetX > 0) targetX = 0;
      thumbTrack.style.transform = `translateX(${targetX}px)`;
    }

    function goTo(idx) {
      if (idx < 0) idx = slideEls.length - 1;
      if (idx >= slideEls.length) idx = 0;
      currentIndex = idx;
      const slideElCurrent = slideEls[currentIndex];
      const numStr = slideElCurrent.dataset.number || String(currentIndex + 1).padStart(2, '0');
      swapLeftTextPerLine(leftBox, slideElCurrent);
      swapLeftImageWipe(slideElCurrent, leftHold);
      swapNumber(numWrap, numStr);
      setProgressBar(progressEl, currentIndex, slideEls.length);
      updateThumbPosition(currentIndex);
    }

    // Initial render
    goTo(0);

    const handleNext = () => {
      if (isAnimating) return;
      startCooldown();
      goTo(currentIndex + 1);
    };

    const handlePrev = () => {
      if (isAnimating) return;
      startCooldown();
      goTo(currentIndex - 1);
    };

    if (nextBtn) nextBtn.addEventListener('click', handleNext);
    if (prevBtn) prevBtn.addEventListener('click', handlePrev);

    const handleResize = () => {
      updateThumbPosition(currentIndex);
      recomputeDistances();
    };
    window.addEventListener('resize', handleResize);

    // --- 3. SWIPE LOGIC ---
    let touchStartX = 0;
    let touchEndX = 0;
    const SWIPE_THRESHOLD = 50;

    const handleTouchStart = (e) => {
      touchStartX = e.changedTouches[0].screenX;
    };

    const handleTouchEnd = (e) => {
      touchEndX = e.changedTouches[0].screenX;
      if (touchEndX < touchStartX - SWIPE_THRESHOLD) {
        if (isAnimating) return;
        startCooldown();
        goTo(currentIndex + 1);
      }
      if (touchEndX > touchStartX + SWIPE_THRESHOLD) {
        if (isAnimating) return;
        startCooldown();
        goTo(currentIndex - 1);
      }
    };

    section.addEventListener('touchstart', handleTouchStart, { passive: true });
    section.addEventListener('touchend', handleTouchEnd, { passive: true });

    // CLEANUP
    return () => {
      clearInterval(lenisInterval);
      if (window.__lenis) {
        window.__lenis.off('scroll', updateGrow);
      }
      window.removeEventListener('scroll', updateGrow);
      if (nextBtn) nextBtn.removeEventListener('click', handleNext);
      if (prevBtn) prevBtn.removeEventListener('click', handlePrev);
      window.removeEventListener('resize', handleResize);
      if (section) {
        section.removeEventListener('touchstart', handleTouchStart);
        section.removeEventListener('touchend', handleTouchEnd);
      }
      if (leftWrapper) leftWrapper.removeEventListener('click', triggerGallery);
      if (rightWrapper) rightWrapper.removeEventListener('click', handleRightWrapperClick);
    };
  }, []);

  return (
    <section 
      ref={sectionRef}
      className="grow-section section-4" 
      data-grow-distance="120vh" 
      data-grow-start="0.5" 
      data-grow-end="1"
      data-video-start="1.3" 
      data-video-end="1.05" 
      data-video-curve="0.7" 
      data-grow-hold="40vh"
    >
      <div className="pin" ref={pinRef}>
        <div className="frame" ref={frameRef}>
          <section className="section-2 section-2 is-active" id="gallery-interior">
            <div className="section-2-maxw">
              <div className="section-2-left" ref={leftWrapperRef}>
                <div className="section-2-left-holder" ref={leftHoldRef}>
                  <div className="fit">
                    <picture>
                      <img src="/assets/argo/1.webp" alt="Argo Yacht" />
                    </picture>
                  </div>
                </div>
              </div>

              <div className="section-2-right" ref={rightWrapperRef}>
                <div className="section-2-right-up" ref={rightUpRef}>
                  <div className="buttons-slider" ref={buttonsSliderRef}>
                    <div className="slider-btn prev" aria-label="Prev" ref={prevBtnRef}>
                      <img src="/assets/img/right-arrow-svgrepo-com.svg" alt="" />
                      <span>Prev</span>
                    </div>
                    <div className="slider-btn next" aria-label="Previous" ref={nextBtnRef}>
                      <span>Next</span>
                      <img src="/assets/img/right-arrow-svgrepo-com.svg" alt="" />
                    </div>
                  </div>
                  <div className="section-2-right-down-right" ref={rightDownRef}>
                    <div className="thumb-viewport" ref={thumbViewportRef}>
                      <div className="thumb-track" ref={thumbTrackRef}>
                      </div>
                    </div>
                  </div>
                  <div className="progress-bar-pr">
                    <div className="section-2-numbers">
                      <span className="num-swap-wrap" ref={numWrapRef}>
                        <span className="section-2-numbers-current num-swap">01</span>
                      </span>
                      <div className="progress-bar-p" ref={progressElRef}></div>
                      <span className="section-2-numbers-all" ref={numAllElRef}>05</span>
                    </div>
                  </div>
                </div>

                <div className="section-2-right-down grid" ref={rightDownGridRef}>
                  <div className="section-2-right-down-left" ref={leftBoxRef}>
                    <div className="active-left">
                    </div>
                  </div>
                </div>

                <div className="section-2-slides" aria-hidden="true" hidden ref={slidesRef}>
                  <article className="slide" data-number="01">
                    <div className="slide-text">
                      <h4>Luminous night glow</h4>
                      <p>Experience the atmosphere</p>
                    </div>
                    <div className="slide-left-picture">
                      <picture>
                        <img src="/assets/argo/7.webp" alt="Yacht Argo Luminous Night" />
                      </picture>
                    </div>
                    <div className="slide-picture">
                      <picture>
                        <img src="/assets/argo/argo-bird.jpg" alt="Yacht Argo" />
                      </picture>
                    </div>
                  </article>
                  <article className="slide" data-number="02">
                    <div className="slide-text">
                      <h4>Panoramic mastery</h4>
                      <p>Unrivaled grace at sea</p>
                    </div>
                    <div className="slide-left-picture">
                      <picture>
                        <img src="/assets/argo/argo-bird.jpg" alt="Yacht Argo Panoramic" />
                      </picture>
                    </div>
                    <div className="slide-picture">
                      <picture>
                        <img src="/assets/argo/4.webp" alt="Yacht Argo" />
                      </picture>
                    </div>
                  </article>
                  <article className="slide" data-number="03">
                    <div className="slide-text">
                      <h4>Historic portside</h4>
                      <p>Unlock hidden coves</p>
                    </div>
                    <div className="slide-left-picture">
                      <picture>
                        <img src="/assets/argo/4.webp" alt="Yacht Argo Portside" />
                      </picture>
                    </div>
                    <div className="slide-picture">
                      <picture>
                        <img src="/assets/argo/9.webp" alt="Yacht Argo" />
                      </picture>
                    </div>
                  </article>
                  <article className="slide" data-number="04">
                    <div className="slide-text">
                      <h4>Private water realm</h4>
                      <p>Sapphire waters await</p>
                    </div>
                    <div className="slide-left-picture">
                      <picture>
                        <img src="/assets/argo/9.webp" alt="Yacht Argo Water Realm" />
                      </picture>
                    </div>
                    <div className="slide-picture">
                      <picture>
                        <img src="/assets/argo/12.webp" alt="Yacht Argo" />
                      </picture>
                    </div>
                  </article>
                  <article className="slide" data-number="05">
                    <div className="slide-text">
                      <h4>Peerless presence</h4>
                      <p>Unscripted prestige</p>
                    </div>
                    <div className="slide-left-picture">
                      <picture>
                        <img src="/assets/argo/12.webp" alt="Yacht Argo Presence" />
                      </picture>
                    </div>
                    <div className="slide-picture">
                      <picture>
                        <img src="/assets/argo/7.webp" alt="Yacht Argo" />
                      </picture>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
};