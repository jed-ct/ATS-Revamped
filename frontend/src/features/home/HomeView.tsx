"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatLongDate } from "@/lib/format";
import { AlumniGeoMap } from "@/components/maps/AlumniGeoMap";
import { EChartBox } from "@/components/charts/EChartBox";
import {
  buildAnnualGraduatesOption,
  buildDegreeDistributionOption,
} from "@/lib/charts/chartPalettes";
import type { AddressType, AnnualGraduatePoint, DegreeStat } from "@/types/analytics";
import type { NewsArticle } from "@/types/news";

interface HomeViewProps {
  isAdmin: boolean;
}

export function HomeView({ isAdmin }: HomeViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [addressType, setAddressType] = useState<AddressType>("Present");
  const [analyticsVisible, setAnalyticsVisible] = useState(false);
  const [annualData, setAnnualData] = useState<AnnualGraduatePoint[]>([]);
  const [degreeData, setDegreeData] = useState<DegreeStat[]>([]);
  const [latestNews, setLatestNews] = useState<NewsArticle[]>([]);

  const analyticsSectionRef = useRef<HTMLElement | null>(null);

  // Auto-rotate hero carousel every 3000ms (respects prefers-reduced-motion)
  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [paused]);

  // Initialize home analytics charts immediately after client mount
  useEffect(() => {
    setAnalyticsVisible(true);
  }, []);

  // Load home analytics datasets when visible
  useEffect(() => {
    if (!analyticsVisible) return;
    let active = true;
    Promise.all([
      api.analytics.getAnnualGraduates({}),
      api.analytics.getDegrees({}, "count_desc"),
    ]).then(([annual, degrees]) => {
      if (!active) return;
      setAnnualData(annual);
      setDegreeData(degrees);
    });
    return () => {
      active = false;
    };
  }, [analyticsVisible]);

  // Load 3 latest news articles
  useEffect(() => {
    let active = true;
    api.news.list({ page: 1, limit: 3, sort: "newest" }).then((res) => {
      if (active) setLatestNews(res.items);
    });
    return () => {
      active = false;
    };
  }, []);

  const annualOption = useMemo(() => buildAnnualGraduatesOption(annualData), [annualData]);
  const degreeOption = useMemo(() => buildDegreeDistributionOption(degreeData, true), [degreeData]);

  const prefix = isAdmin ? "/admin" : "";
  const fallbackClasses = ["media-news-1", "media-news-2", "media-news-3"];

  return (
    <main className="home-main">
      <section className="hero-section" aria-label="Featured highlights">
        <div
          className="hero-carousel"
          data-carousel
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="hero-track" data-carousel-track>
            <article
              className={`hero-slide slide-1${activeSlide === 0 ? " is-active" : ""}`}
              data-carousel-slide
              aria-hidden={activeSlide !== 0}
            >
              <div className="hero-overlay" />
              <div className="hero-content">
                <p className="hero-kicker">Alumni Relations Office</p>
                <h1>Stay Connected to the UP Baguio Alumni Community</h1>
                <p>
                  Track alumni outcomes, revisit featured stories, and discover opportunities to
                  engage with the University.
                </p>
                <div className="hero-actions">
                  {isAdmin ? (
                    <a className="home-btn home-btn-primary" href="/admin/database">
                      View Database
                    </a>
                  ) : (
                    <a className="home-btn home-btn-primary" href="/survey">
                      Take the Survey
                    </a>
                  )}
                </div>
              </div>
            </article>

            <article
              className={`hero-slide slide-2${activeSlide === 1 ? " is-active" : ""}`}
              data-carousel-slide
              aria-hidden={activeSlide !== 1}
            >
              <div className="hero-overlay" />
              <div className="hero-content">
                <p className="hero-kicker">Featured Alumni</p>
                <h2>Stories of Leadership, Service, and Excellence</h2>
                <p>
                  Celebrate alumni who are making meaningful impact in their professions,
                  communities, and disciplines.
                </p>
                <div className="hero-actions">
                  <a className="home-btn home-btn-primary" href={`${prefix}/news`}>
                    Read Stories
                  </a>
                  <a className="home-btn home-btn-outline" href={`${prefix}/news?view=featured`}>
                    View Featured Alumni
                  </a>
                </div>
              </div>
            </article>

            <article
              className={`hero-slide slide-3${activeSlide === 2 ? " is-active" : ""}`}
              data-carousel-slide
              aria-hidden={activeSlide !== 2}
            >
              <div className="hero-overlay" />
              <div className="hero-content">
                <p className="hero-kicker">ARO Services</p>
                <h2>Data-Driven Insights for Alumni Development</h2>
                <p>
                  Explore trends and milestones that help shape better alumni programs and
                  institutional planning.
                </p>
                <div className="hero-actions">
                  <a className="home-btn home-btn-primary" href={`${prefix}/analytics`}>
                    View Analytics
                  </a>
                </div>
              </div>
            </article>
          </div>

          <div className="hero-controls" aria-label="Carousel controls">
            <button
              className="hero-control"
              type="button"
              data-carousel-prev
              aria-label="Previous slide"
              onClick={() => setActiveSlide((prev) => (prev + 2) % 3)}
            >
              <i className="fas fa-chevron-left" aria-hidden="true" />
            </button>
            <div className="hero-dots" role="tablist" aria-label="Featured slide selector">
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  className={`hero-dot${activeSlide === i ? " is-active" : ""}`}
                  type="button"
                  data-carousel-dot={i}
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => setActiveSlide(i)}
                />
              ))}
            </div>
            <button
              className="hero-control"
              type="button"
              data-carousel-next
              aria-label="Next slide"
              onClick={() => setActiveSlide((prev) => (prev + 1) % 3)}
            >
              <i className="fas fa-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="quick-links" aria-label="Quick links">
        <a className="quick-link-btn" href={`${prefix}/analytics`}>
          Analytics
        </a>
        <a className="quick-link-btn" href={`${prefix}/news?view=featured`}>
          Featured Alumni
        </a>
        <a className="quick-link-btn" href={`${prefix}/gallery`}>
          Gallery
        </a>
      </section>

      <section
        ref={analyticsSectionRef}
        className="home-analytics-section"
        aria-label="Alumni analytics snapshot"
        data-home-analytics
      >
        <div className="section-heading-wrap">
          <h2 className="section-heading">Our Alumni</h2>
        </div>
        <div className="analytics-container">
          <article className="analytics-heatmap">
            <div className="home-analytics-card-header">
              <div className="home-map-title-wrap">
                <h3>
                  <i className="fas fa-globe-asia" />
                  Geographic Distribution of Alumni
                </h3>
                <p className="home-map-note">
                  Click and drag to move. scroll to zoom in/out. Double-click any empty space to
                  reset view.
                </p>
              </div>

              <div className="premium-dropdown">
                <select
                  id="map-view-selector"
                  value={addressType}
                  onChange={(e) => setAddressType(e.target.value as AddressType)}
                >
                  <option value="Present">By Present Address</option>
                  <option value="Employment">By Employment Address</option>
                </select>
              </div>
            </div>
            <div className="home-map-frame">
              {analyticsVisible && (
                <AlumniGeoMap isAdmin={isAdmin} isHomePage addressType={addressType} />
              )}
            </div>
          </article>

          <div className="analytics-right-stack">
            <article className="analytics-graph">
              <div className="home-analytics-card-header">
                <h3>
                  <i className="fas fa-chart-line" /> Annual Graduates
                </h3>
              </div>
              <div className="home-linegraph-frame">
                {analyticsVisible && <EChartBox id="linegraph-home-annual" option={annualOption} />}
              </div>
            </article>

            <article className="analytics-graph">
              <div className="home-analytics-card-header">
                <h3>
                  <i className="fas fa-graduation-cap" /> Degree Distribution
                </h3>
              </div>
              <div className="home-bargraph-frame">
                {analyticsVisible && <EChartBox id="bargraph-home-degree" option={degreeOption} />}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="news-section" aria-label="Latest news" data-news-list>
        <div className="section-heading-wrap">
          <h2 className="section-heading">News</h2>
        </div>
        <div className="news-container">
          {latestNews.length > 0 ? (
            latestNews.map((item, index) => {
              const fallback = fallbackClasses[index % 3];
              const mediaClass = item.imageUrl ? "news-media" : `news-media ${fallback}`;
              return (
                <a
                  key={item.id}
                  className="news-card"
                  href={`${prefix}/news/${item.id}`}
                  aria-label={`Read more about ${item.title}`}
                >
                  <div
                    className={mediaClass}
                    style={item.imageUrl ? { backgroundImage: `url('${item.imageUrl}')` } : undefined}
                  />
                  <div className="news-body">
                    <span className="news-tag">{formatLongDate(item.createdAt)}</span>
                    <h3>{item.title}</h3>
                    <p>{item.contentSummary || "Click below to read the full details."}</p>
                    <span className="news-link">
                      READ MORE <i className="fas fa-chevron-right" />
                    </span>
                  </div>
                </a>
              );
            })
          ) : (
            <p
              style={{
                gridColumn: "1 / -1",
                textAlign: "center",
                color: "var(--light-gray)",
                padding: "40px",
              }}
            >
              No recent news available at the moment.
            </p>
          )}
        </div>
        <div className="section-actions">
          <a className="home-btn home-btn-primary" href={`${prefix}/news`}>
            Go to News
          </a>
        </div>
      </section>
    </main>
  );
}
