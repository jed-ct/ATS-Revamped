import React from "react";

export function SiteFooter() {
  return (
    <footer>
      <div
        className="footer-bg-wrapper"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(9, 68, 36, 0.9), rgba(123, 17, 19, 0.85)), url('/assets/aro_footer.jpg')",
        }}
      >
        <div className="footer-content">
          <h3>UPB Alumni Relations Office</h3>

          <div className="contact-info">
            <div>
              <i className="fas fa-home" />
              <span>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=University+of+the+Philippines+Baguio,+Governor+Pack+Road,+Baguio+City,+Philippines+2600"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  1st Floor, Iskolar ng Bayan Building, University of the Philippines Baguio,
                  Governor Pack Road, Baguio City, Philippines 2600
                </a>
              </span>
            </div>
            <div>
              <i className="fas fa-phone" />
              <span>(074) 444-8719</span>
            </div>
            <div>
              <i className="fas fa-envelope" />
              <span>
                <a href="mailto:alumni.upbaguio@up.edu.ph">alumni.upbaguio@up.edu.ph</a>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="copyright">Copyright All Rights Reserved</div>
    </footer>
  );
}
