export const Footer = () => {
  return (
    <footer>
      <div className="footer-top">
        <div className="maxw container grid">
          {/*
          <div className="footer-top-left">
            <div className="footer-top-left-1">
              <h2>connect with your dedicated yacht representative.</h2>
            </div>
            <div className="footer-top-left-2">
              <button className="main-button">
                <a href="">contact broker</a>
              </button>
            </div>
          </div>

          <div className="footer-top-1">
            <h2>connect with your dedicated yacht representative.</h2>
          </div>
          */}
          <div className="footer-line"></div>
        </div>
      </div>

      <div className="maxw container grid">
        <div className="footer-element footer-logo-element">
          <div className="footer-logo">
            <img src="assets/img/a.svg" alt="Argo Logo" />
          </div>
        </div>
        <div className="footer-element footer-text-element">
          <a href="index.html" className="footer-text footer-text-active"><img src="assets/img/60947.png" alt="" />home</a>
          <a href="the-yacht.html" className="footer-text"><img src="assets/img/60947.png" alt="" />the yacht</a>
          <a href="crew.html" className="footer-text"><img src="assets/img/60947.png" alt="" />crew</a>
        </div>
        <div className="footer-element">
          <a href="#l" className="footer-text"><img src="assets/img/60947.png" alt="" />experiences</a>
          <a href="retreats.html" className="footer-text"><img src="assets/img/60947.png" alt="" />retreats</a>
          <a href="corporate.html" className="footer-text"><img src="assets/img/60947.png" alt="" />corporate</a>
        </div>
        <div className="footer-element footer-element-last">
          <a href="cruise-post.html" className="footer-text"><img src="assets/img/60947.png" alt="" />events</a>
          <a href="destinations.html" className="footer-text"><img src="assets/img/60947.png" alt="" />destinations</a>
          <a href="about-us.html" className="footer-text"><img src="assets/img/60947.png" alt="" />about us</a>
        </div>
        <div className="footer-bottom">
          <div className="menu-socials">
            <a href="">
              <img src="assets/img/Link.svg" alt="Social Link" />
            </a>
            <a href="">
              <img src="assets/img/Link-1.svg" alt="Social Link" />
            </a>
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <a href="privacy-policy.html" className="footer-bottom-link">Privacy policy</a>
            <a href="terms-and-conditions.html" className="footer-bottom-link">Terms of service</a>
          </div>
          <div>© Argo 2026 All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
};