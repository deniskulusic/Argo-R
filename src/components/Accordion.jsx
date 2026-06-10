import React, { useEffect, useRef } from 'react';

const faqItems = [
  {
    question: "when is the ideal season for a croatian charter?",
    answer: "The premier cruising season in Croatia extends from late spring through autumn. While July and August offer the vibrant energy of the high season, June and September provide a more temperate and serene experience. For those seeking the ultimate in privacy and mild Mediterranean weather, May and October offer a peaceful, exclusive window to explore the Adriatic’s hidden gems."
  },
  {
    question: "how is the charter rate for argo calculated?",
    answer: "The total investment for an Argo charter comprises the net charter fee plus the standard 13% Croatian VAT. Additionally, an Advance Provisioning Allowance (APA), typically 30% to 40% of the net fee, is allocated to cover individual expenses such as fuel, gourmet provisions, and tailored guest requests."
  },
  {
    question: "what is the guest capacity of argo?",
    answer: "Argo is uniquely designed to accommodate twenty-six guests in absolute comfort across thirteen residential suites. The configuration includes eleven sophisticated double cabins and two twin cabins, all featuring private en-suite facilities."
  },
  {
    question: "what is the customary gratuity for the crew?",
    answer: "While entirely at your discretion and based on your personal satisfaction, gratuities typically range between 5% and 15% of the net charter fee. This gesture serves as a distinguished acknowledgement of the crew’s dedicated service and attention to detail."
  },
  {
    question: "where is argo’s home port?",
    answer: "Argo is based in the historic city of Split. She occupies a premium position in the ACI Marina, offering guests a commanding view of the Diocletian’s Palace and the charming Old Town."
  },
  {
    question: "is embarkation in dubrovnik possible?",
    answer: "Yes, we offer curated embarkation and delivery to Dubrovnik or any other destination along the Croatian coast. A delivery fee is applied, calculated purely on the fuel required to reach your preferred starting point."
  }
];

export const Accordion = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    
    const acordation = containerRef.current.querySelectorAll('.faq');
    
    const handleAccordionClick = function () {
      var faqa = this.classList.contains("active");
      var elems = containerRef.current.querySelectorAll(".faq.active");
      
      setTimeout(() => {
        if (window.__lenis) window.__lenis.resize();
      }, 550);

      [].forEach.call(elems, function (el) {
        el.classList.remove("active");
      });

      if (faqa) {
        this.classList.remove("active");
      } else {
        this.classList.add("active");
      }
    };

    for (let i = 0; i < acordation.length; i++) {
      acordation[i].addEventListener('click', handleAccordionClick);
    }

    return () => {
      for (let i = 0; i < acordation.length; i++) {
        acordation[i].removeEventListener('click', handleAccordionClick);
      }
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Collect targets within this specific component
    const textEls = Array.from(containerRef.current.querySelectorAll('.reveal-text'));
    const imageEls = Array.from(containerRef.current.querySelectorAll('.reveal-image'));
    const targets = [...textEls, ...imageEls];

    if (!targets.length) return;

    // Optional: lightweight stagger for siblings
    const applyStagger = (els, base = 70) => {
      els.forEach((el, i) => {
        if (!el.matches('.reveal-text')) return;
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

    // If reduced motion, just mark them visible and bail
    if (prefersReduced) {
      targets.forEach(el => el.classList.add('is-inview'));
      return;
    }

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

    targets.forEach(t => io.observe(t));

    return () => {
      io.disconnect();
    };
  }, []);

  return (
    <section className="acordation" ref={containerRef}>
      <div className="maxw container grid">
        <h2 className="reveal-text">FAQ</h2>
        <div className="acordation-grid">
          {faqItems.map((item, index) => (
            <div key={index} className="faq hc-this reveal-text">
              <div className="faq-heading">
                <h5>{item.question}</h5>
                <span className="arrow-a"></span>
              </div>
              <p className="faq-content">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};