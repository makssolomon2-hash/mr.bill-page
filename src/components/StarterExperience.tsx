"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { navigation } from "@/components/navigation";

const imagePath = "/assets/media/media/images/";
const svgPath = "/assets/svgs/svgs/";

export function SectionMotion() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const page = marker.current?.parentElement;
    if (!page) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(page.querySelectorAll(".section-heading > *, .demo-card"), {
        y: 24,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      page.querySelectorAll<HTMLElement>(".course-preview, .archive-heading, .archive-card").forEach((element) => {
        gsap.from(element, {
          y: 30,
          opacity: 0.25,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: element, start: "top 92%", once: true },
        });
      });
    });
    return () => motion.revert();
  }, []);

  return <span ref={marker} hidden />;
}

export default function StarterExperience({ children }: { children: React.ReactNode }) {
  const shell = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelTrigger = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<"profile-sidebar" | "profile-header" | "notifications" | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function togglePanel(next: "profile-sidebar" | "profile-header" | "notifications", trigger: HTMLButtonElement) {
    panelTrigger.current = trigger;
    setSearchOpen(false);
    setPanel((current) => current === next ? null : next);
  }

  useEffect(() => {
    if (!panel) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !panelTrigger.current?.contains(event.target)) {
        setPanel(null);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPanel(null);
        panelTrigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panel]);

  function scrollToTop() {
    const scrollEvent = new Event("mr-bill:scroll-top", { cancelable: true });
    if (window.dispatchEvent(scrollEvent)) {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }

  function returnToTop(event: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname !== "/" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    scrollToTop();
  }

  function playIntro() {
    if (!shell.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animation.current?.kill();
    const chrome = shell.current.querySelectorAll("[data-chrome]");
    const links = shell.current.querySelectorAll("[data-nav-intro]");
    animation.current = gsap.timeline()
      .to([...chrome, ...links], { opacity: 0, duration: 0.13, stagger: 0.01, ease: "power2.in" })
      .to(chrome, { opacity: 1, duration: 0.3, stagger: 0.025, ease: "power2.out" })
      .fromTo(links, { opacity: 0, x: -8 }, {
        opacity: 1, x: 0, duration: 0.32, stagger: 0.045, ease: "power3.out",
      }, "-=0.25");
  }

  function resetHero() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) scrollToTop();
    playIntro();
    window.dispatchEvent(new Event("mr-bill:replay-intro"));
  }

  useEffect(() => {
    if (pathname !== "/") return;
    gsap.registerPlugin(ScrollTrigger);
    const resetIntro = () => {
      animation.current?.kill();
      const elements = shell.current?.querySelectorAll("[data-chrome], [data-nav-intro]");
      if (elements) gsap.set(elements, { clearProps: "opacity,transform,filter" });
    };
    const context = gsap.context(() => {
      const motion = gsap.matchMedia();
      motion.add("(prefers-reduced-motion: no-preference)", () => {
        playIntro();
        return resetIntro;
      });
      return () => motion.revert();
    }, shell);
    return () => {
      context.revert();
      resetIntro();
    };
  }, [pathname]);

  const results = navigation.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className={`app-shell${collapsed ? " is-collapsed" : ""}${mobileExpanded ? " mobile-expanded" : ""}`} ref={shell}>
      <aside className="sidebar" aria-label="Main sidebar">
        <div className="sidebar-top" data-chrome>
          <Link className="brand" href="/#top" aria-label="Mr. Bill home" onClick={returnToTop}>
            <Image className="brand-wordmark" src={`${imagePath}mr-1.png`} alt="" width={800} height={94} priority />
            <Image className="sidebar-icon" src="/assets/app-icon.webp" alt="" width={32} height={32} loading="eager" unoptimized />
          </Link>
        </div>
        <button className="collapse-button" type="button" aria-label="Toggle sidebar" onClick={() => { setCollapsed(!collapsed); setMobileExpanded(!mobileExpanded); }}>
          <Image className="collapse-arrow" src={`${svgPath}icon-6.svg`} alt="" width={14} height={14} />
        </button>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={`nav-link${pathname === item.href ? " active" : ""}`} aria-current={pathname === item.href ? "page" : undefined} title={item.label} data-nav-intro onClick={(event) => { setMobileExpanded(false); setPanel(null); if (item.href === "/") returnToTop(event); }}>
              <Image src={`${imagePath}${item.icon}`} alt="" width={22} height={22} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom" data-chrome>
          <Link className="help-link" href="/help" aria-label="Help and Legal">
            <Image src={`${svgPath}icon-10.svg`} alt="" width={16} height={16} />
            <span>Help &amp; Legal</span>
            <small>v.0</small>
          </Link>
          <p className="sidebar-disclaimer">Demo only. Not the official Mr. Bill website.</p>
          <button className="profile" type="button" aria-label="Open profile menu" aria-expanded={panel === "profile-sidebar"} aria-controls={panel === "profile-sidebar" ? "profile-panel" : undefined} onClick={(event) => togglePanel("profile-sidebar", event.currentTarget)}>
            <Image src={`${imagePath}image.png`} alt="" width={28} height={28} />
            <span><strong>SLMN</strong><small>Hardcore Abletoneer</small></span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar" data-chrome>
          <div className="history-buttons">
            <button type="button" aria-label="Go back" onClick={() => router.back()}><Image src={`${svgPath}icon-8.svg`} alt="" width={16} height={16} /></button>
            <button type="button" aria-label="Go forward" onClick={() => router.forward()}><Image src={`${svgPath}icon-9.svg`} alt="" width={16} height={16} /></button>
          </div>
          <div className="header-actions">
            <Link href="/help" aria-label="Help and information"><Image src={`${svgPath}icon-10.svg`} alt="" width={18} height={18} /></Link>
            <button type="button" aria-label="Notifications" aria-expanded={panel === "notifications"} aria-controls={panel === "notifications" ? "notification-panel" : undefined} onClick={(event) => togglePanel("notifications", event.currentTarget)}><Image src={`${svgPath}icon-11.svg`} alt="" width={18} height={18} /></button>
            <button type="button" aria-label="Search navigation" aria-expanded={searchOpen} onClick={() => { setPanel(null); setSearchOpen(!searchOpen); }}><Image src={`${svgPath}icon-13.svg`} alt="" width={18} height={18} /></button>
            <button className="header-avatar" type="button" aria-label="Open profile menu" aria-expanded={panel === "profile-header"} aria-controls={panel === "profile-header" ? "profile-panel" : undefined} onClick={(event) => togglePanel("profile-header", event.currentTarget)}><Image src={`${imagePath}image.png`} alt="" width={28} height={28} /></button>
          </div>
          {searchOpen && (
            <div className="search-panel">
              <label htmlFor="nav-search">Find a page</label>
              <input id="nav-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages..." />
              {results.length ? results.map((item) => <Link key={item.href} href={item.href} onClick={() => { setSearchOpen(false); setQuery(""); }}>{item.label}</Link>) : <p>No pages found.</p>}
            </div>
          )}
        </header>
        {children}
        {pathname === "/" && <button className="replay-button" type="button" onClick={resetHero} data-chrome aria-label="Reset hero" title="Reset hero">↻</button>}
      </div>
      {(panel === "profile-sidebar" || panel === "profile-header") && (
        <div className={`profile-panel ${panel}`} id="profile-panel" ref={panelRef} role="region" aria-label="Profile menu">
          <div className="profile-panel-heading">
            <Image src={`${imagePath}image.png`} alt="" width={38} height={38} />
            <div><strong>SLMN</strong><span>Hardcore Abletoneer</span></div>
            <button type="button" aria-label="Close profile menu" onClick={() => { setPanel(null); panelTrigger.current?.focus(); }}>×</button>
          </div>
          <div className="profile-panel-links">
            <button type="button" disabled><Image src={`${imagePath}home.png`} alt="" width={23} height={23} /> Account <small>Demo</small></button>
            <Link href="/#membership" onClick={() => setPanel(null)}><Image src={`${imagePath}perks.png`} alt="" width={23} height={23} /> Subscription <span aria-hidden="true">›</span></Link>
            <Link href="/music-project-files" onClick={() => setPanel(null)}><Image src={`${imagePath}discography.png`} alt="" width={23} height={23} /> Your Content <span aria-hidden="true">›</span></Link>
            <button type="button" disabled><Image src={`${imagePath}theartof.png`} alt="" width={23} height={23} /> Settings <small>Demo</small></button>
            <Link href="/help" onClick={() => setPanel(null)}><Image src={`${imagePath}privacy.png`} alt="" width={23} height={23} /> Help &amp; feedback <span aria-hidden="true">›</span></Link>
          </div>
          <div className="profile-preferences">
            <div className="theme-setting">
              <span>Theme</span>
              <button className="theme-toggle" type="button" role="switch" aria-label="Light theme" aria-checked={theme === "light"} title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                <svg className="theme-icon-moon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" /></svg>
                <svg className="theme-icon-sun" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42" /></svg>
              </button>
            </div>
            <p>Language <span>English</span></p>
          </div>
          <p className="profile-demo-note">Demo only. This is not the official mrbillstunes.com website. Account actions are unavailable.</p>
        </div>
      )}
      {panel === "notifications" && (
        <div className="notification-panel" id="notification-panel" ref={panelRef} role="region" aria-label="Notifications">
          <div className="notification-heading"><strong>Notifications</strong><button type="button" aria-label="Close notifications" onClick={() => { setPanel(null); panelTrigger.current?.focus(); }}>×</button></div>
          <p>No notifications yet.</p>
          <small>Notifications are a frontend preview.</small>
        </div>
      )}
    </div>
  );
}
