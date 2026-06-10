import React, { useState, useEffect, useRef } from 'react';

export const ModalGallery = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [images, setImages] = useState([]);
  const [transitionImmediate, setTransitionImmediate] = useState(true);
  const galleryRef = useRef(null);

  const totalSlides = images.length;

  const closeGallery = () => {
    setIsOpen(false);
    if (window.__lenis) window.__lenis.start();
  };

  useEffect(() => {
    // Expose global API for cross-component triggering (e.g. from MainSlider)
    window.openGlobalGallery = (imageUrls, startIndex) => {
      if (imageUrls && imageUrls.length > 0) {
        setImages(imageUrls);
        setCurrentIndex(startIndex);
        setTransitionImmediate(true); // Jump instantly on open
        setIsOpen(true);
        if (window.__lenis) window.__lenis.stop();
      }
    };

    return () => {
      delete window.openGlobalGallery;
      // Ensure Lenis restarts if component unmounts while open
      if (window.__lenis) window.__lenis.start();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeGallery();
      else if (e.key === 'ArrowLeft') {
        setTransitionImmediate(false);
        setCurrentIndex(prev => Math.max(0, prev - 1));
      }
      else if (e.key === 'ArrowRight') {
        setTransitionImmediate(false);
        setCurrentIndex(prev => Math.min(totalSlides - 1, prev + 1));
      }
    };

    let touchStartX = 0;
    const SWIPE_THRESHOLD = 50;
    
    const handleTouchStart = (e) => {
      touchStartX = e.changedTouches[0].screenX;
    };
    
    const handleTouchEnd = (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      // Swipe LEFT (Go Next)
      if (touchEndX < touchStartX - SWIPE_THRESHOLD) {
        setTransitionImmediate(false);
        setCurrentIndex(prev => Math.min(totalSlides - 1, prev + 1));
      }
      // Swipe RIGHT (Go Prev)
      if (touchEndX > touchStartX + SWIPE_THRESHOLD) {
        setTransitionImmediate(false);
        setCurrentIndex(prev => Math.max(0, prev - 1));
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    
    const galleryEl = galleryRef.current;
    if (galleryEl) {
       galleryEl.addEventListener('touchstart', handleTouchStart, { passive: true });
       galleryEl.addEventListener('touchend', handleTouchEnd, { passive: true });
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (galleryEl) {
         galleryEl.removeEventListener('touchstart', handleTouchStart);
         galleryEl.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [isOpen, totalSlides]);

  const handlePrev = () => {
    setTransitionImmediate(false);
    setCurrentIndex(prev => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setTransitionImmediate(false);
    setCurrentIndex(prev => Math.min(totalSlides - 1, prev + 1));
  };

  return (
    <div 
      className={`fullscreen-gallery ${isOpen ? 'is-open' : ''}`} 
      aria-hidden={!isOpen}
      ref={galleryRef}
    >
      <div className="gallery-counter-div">
        <span>GALLERY</span>
        <div className="gallery-counter">{images.length > 0 ? `${currentIndex + 1}/${totalSlides}` : ''}</div>
      </div>

      <div className="gallery-content">
        <div className="gallery-image-viewport">
          <div 
            className="gallery-track" 
            style={{ 
              transform: `translateX(${currentIndex * -100}vw)`, 
              transitionDuration: transitionImmediate ? '0ms' : '700ms'
            }}
          >
            {images.map((url, i) => (
              <div className="gallery-slide" key={i}>
                <img src={url} alt={`Gallery image ${i + 1}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="buttons-slider-galery">
          <button 
            className="gallery-nav-btn gallery-prev" 
            aria-label="Previous Image" 
            disabled={currentIndex === 0}
            onClick={handlePrev}
          >
            &larr;
          </button>
          <button 
            className="gallery-close-btn gallery-nav-btn" 
            aria-label="Close Gallery"
            onClick={closeGallery}
          >
            ✕
          </button>
          <button 
            className="gallery-nav-btn gallery-next" 
            aria-label="Next Image"
            disabled={currentIndex === totalSlides - 1}
            onClick={handleNext}
          >
            &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};