import React, { useRef, useEffect } from 'react';

export const SocialSlider = () => {
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !viewport || !track) return;

    // =======================================================
    // 1. REVEAL OBSERVER LOGIC
    // =======================================================
    const textEls = Array.from(section.querySelectorAll('.reveal-text'));
    const imageEls = Array.from(section.querySelectorAll('.reveal-image'));
    const targets = [...textEls, ...imageEls];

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

    const io = new IntersectionObserver((entries, obs) => {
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

    // =======================================================
    // 2. CURSOR LOGIC
    // =======================================================
    const cursor = document.createElement('div');
    cursor.className = 'drag-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = `
      <span class="label">scroll</span>
      <span class="plus-icon">+</span>
      <div class="ring" aria-hidden="true"></div>
    `;
    document.body.appendChild(cursor);

    let cursorRAF = null;
    let cursorX = 0, cursorY = 0;
    let targetX = 0, targetY = 0;
    let cursorScale = 1, targetScale = 1;

    function showCursor() { 
      cursor.classList.add('show'); 
      if (cursorRAF == null) cursorLoop(); 
    }
    
    function hideCursor() { 
      cursor.classList.remove('show'); 
      if (cursorRAF != null) { 
        cancelAnimationFrame(cursorRAF); 
        cursorRAF = null; 
      } 
    }

    function cursorLoop() {
      cursorX += (targetX - cursorX) * 0.18;
      cursorY += (targetY - cursorY) * 0.18;
      cursorScale += (targetScale - cursorScale) * 0.15;
      cursor.style.left = cursorX + 'px';
      cursor.style.top = cursorY + 'px';
      cursor.style.transform = `translate(-50%, -50%) scale(${cursorScale})`;
      cursorRAF = requestAnimationFrame(cursorLoop);
    }
    
    const handleTouchStart = () => hideCursor();
    window.addEventListener('touchstart', handleTouchStart, { passive: true });

    function setCursorMode(mode) {
      cursor.classList.remove('cursor-mode-drag', 'cursor-mode-scroll', 'cursor-mode-plus');
      cursor.classList.add(`cursor-mode-${mode}`);
      if (mode === 'drag' || mode === 'scroll') {
        const label = cursor.querySelector('.label');
        if (label) label.textContent = mode;
      }
    }

    // =======================================================
    // 3. SLIDER LOGIC
    // =======================================================
    const cards = Array.from(section.querySelectorAll('.card'));
    const dragEnabled = section.dataset.drag !== 'false';

    let offset = 0;
    let baseOffset = 0;
    let maxScroll = 0;
    let stops = [];
    let momentumRAF = null;

    function measure() {
      const viewW = viewport.clientWidth;

      if (cards.length === 0) {
        baseOffset = 0;
        maxScroll = 0;
        stops = [0];
        return;
      }

      const first = cards[0];
      const last = cards[cards.length - 1];

      const csFirst = window.getComputedStyle(first);
      const csLast = window.getComputedStyle(last);

      const firstLeftOuter = first.offsetLeft - (parseFloat(csFirst.marginLeft) || 0);
      const lastRightOuter = last.offsetLeft + last.offsetWidth + (parseFloat(csLast.marginRight) || 0);
      const totalWidth = lastRightOuter - firstLeftOuter;

      baseOffset = -firstLeftOuter;
      maxScroll = Math.max(0, totalWidth - viewW);

      stops = cards.map(card => {
        const cs = window.getComputedStyle(card);
        const leftOuter = card.offsetLeft - (parseFloat(cs.marginLeft) || 0);
        return clamp(-leftOuter);
      });

      offset = clamp(offset);
    }

    function clamp(x) {
      const min = baseOffset - maxScroll;
      const max = baseOffset;
      return Math.max(min, Math.min(max, x));
    }

    function render() {
      track.style.transform = `translateX(${offset}px)`;
    }

    function update() {
      measure();
      if (Math.abs(offset) < 0.001 && Math.abs(baseOffset) > 0.001) {
        offset = baseOffset;
      }
      render();
    }

    const roViewport = new ResizeObserver(update);
    const roTrack = new ResizeObserver(update);
    roViewport.observe(viewport);
    roTrack.observe(track);
    window.addEventListener('load', update);
    update();

    if (!dragEnabled) return;

    let isDragging = false;
    let hasDragged = false;
    let startX = 0, startOffset = 0, lastX = 0, lastTs = 0, velocity = 0;
    const DRAG_THRESHOLD = 3;

    function stopMomentum() { 
      if (momentumRAF != null) {
        cancelAnimationFrame(momentumRAF); 
        momentumRAF = null; 
      }
    }
    
    function startMomentum() {
      stopMomentum();
      const decay = 0.975;
      const minVel = 0.05;
      
      const frame = () => {
        velocity *= decay;
        if (Math.abs(velocity) < minVel) { stopMomentum(); return; }

        offset = clamp(offset + velocity * 16);
        render();

        if (offset === 0 || offset === (baseOffset - maxScroll)) {
          velocity = 0;
          stopMomentum();
          return;
        }
        momentumRAF = requestAnimationFrame(frame);
      };
      momentumRAF = requestAnimationFrame(frame);
    }

    const onPointerEnter = () => {
      showCursor();
      setCursorMode('scroll');
    };
    
    const onPointerLeave = () => { 
      hideCursor(); 
      targetScale = 1; 
    };
    
    const onPointerMoveHover = (e) => { 
      targetX = e.clientX; 
      targetY = e.clientY; 
    };

    viewport.addEventListener('pointerenter', onPointerEnter);
    viewport.addEventListener('pointerleave', onPointerLeave);
    viewport.addEventListener('pointermove', onPointerMoveHover);

    let dragTarget = null;

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      viewport.setPointerCapture(e.pointerId);
      stopMomentum();
      isDragging = true;
      hasDragged = false;
      dragTarget = e.target;
      startX = lastX = e.clientX;
      startOffset = offset;
      lastTs = performance.now();
      velocity = 0;
      setCursorMode('drag');
      targetScale = 0.9;
      viewport.classList.add('dragging');
      e.preventDefault();
    };

    const onClick = (e) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onPointerMoveDrag = (e) => {
      if (!isDragging) return;
      const now = performance.now();
      const dxRaw = e.clientX - startX;

      if (Math.abs(dxRaw) > DRAG_THRESHOLD) {
        hasDragged = true;
      }

      const sensitivity = (e.pointerType === 'touch') ? 2.0 : 1.0;
      const dx = dxRaw * sensitivity;

      offset = clamp(startOffset + dx);
      render();

      const dt = now - lastTs || 16;
      velocity = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTs = now;

      const speed = Math.min(Math.abs(velocity) * 30, 1);
      targetScale = 1 - speed * 0.35;
    };

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      viewport.classList.remove('dragging');
      setCursorMode('scroll');
      targetScale = 1;

      if (Math.abs(velocity) > 0.01 && offset > (baseOffset - maxScroll) + 1 && offset < baseOffset - 1) {
        startMomentum();
      } else {
        offset = clamp(offset);
        render();
      }

      if (!hasDragged && dragTarget && e && e.type === 'pointerup') {
        const anchor = dragTarget.closest('a');
        if (anchor) {
          anchor.click();
        }
      }

      velocity = 0;
    };

    const onDragStart = (e) => e.preventDefault();

    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('click', onClick, { capture: true });
    viewport.addEventListener('pointermove', onPointerMoveDrag);
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', endDrag);
    track.addEventListener('dragstart', onDragStart);

    // =======================================================
    // 4. CLEANUP
    // =======================================================
    return () => {
      io.disconnect();
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('load', update);
      roViewport.disconnect();
      roTrack.disconnect();
      
      viewport.removeEventListener('pointerenter', onPointerEnter);
      viewport.removeEventListener('pointerleave', onPointerLeave);
      viewport.removeEventListener('pointermove', onPointerMoveHover);
      
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('click', onClick, { capture: true });
      viewport.removeEventListener('pointermove', onPointerMoveDrag);
      viewport.removeEventListener('pointerup', endDrag);
      viewport.removeEventListener('pointercancel', endDrag);
      viewport.removeEventListener('lostpointercapture', endDrag);
      track.removeEventListener('dragstart', onDragStart);
      
      stopMomentum();
      hideCursor();
      if (document.body.contains(cursor)) {
        document.body.removeChild(cursor);
      }
    };
  }, []);

  return (
    <section className="section-siner" ref={sectionRef}>
      <div className="maxw container grid">
        <h2 className="reveal-text social-s-text">WE ARE ON SOCIAL MEDIA</h2>
      </div>
      <div className="grid slider-container maxw container reveal-text">
        <div className="slider">
          <div className="slider-viewport" ref={viewportRef}>
            <div className="slider-track" ref={trackRef}>
              <article className="card" style={{ backgroundImage: "url('/assets/argo/2.webp')" }}>
                <a href="" className="card-link"></a>
              </article>
              <article className="card reveal-offset-1" style={{ backgroundImage: "url('/assets/argo/5.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
              <article className="card reveal-offset-2" style={{ backgroundImage: "url('/assets/argo/11.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
              <article className="card reveal-offset-3" style={{ backgroundImage: "url('/assets/argo/3.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
              <article className="card reveal-offset-4" style={{ backgroundImage: "url('/assets/argo/9.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
              <article className="card reveal-offset-5" style={{ backgroundImage: "url('/assets/argo/1.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
              <article className="card reveal-offset-6" style={{ backgroundImage: "url('/assets/argo/4.webp')" }}>
                <a href="https://www.instagram.com/" className="card-link"></a>
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};