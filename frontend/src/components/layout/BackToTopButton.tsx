"use client";

import React, { useEffect, useState } from "react";

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      const threshold = document.documentElement.scrollHeight / 6;
      setVisible(scrollTop > threshold);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <button
      id="back-to-top-btn"
      type="button"
      title="Go to top"
      className={visible ? "show" : ""}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      ▲
    </button>
  );
}
