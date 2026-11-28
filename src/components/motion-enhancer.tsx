"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export default function MotionEnhancer() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      const motion = gsap.matchMedia();
      const header = document.querySelector<HTMLElement>("[data-site-header]");

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        const cleanups: (() => void)[] = [];
        const heroItems = document.querySelectorAll<HTMLElement>("[data-hero-enter]");
        const lenis = new Lenis({ anchors: true, lerp: 0.1 });
        let headerHidden = window.scrollY >= 80;
        let heroEntrance: gsap.core.Tween | null = null;

        if (header) {
          gsap.set(header, {
            autoAlpha: headerHidden ? 0 : 1,
            yPercent: headerHidden ? -140 : 0,
          });
        }

        const setHeaderVisible = (visible: boolean) => {
          if (!header || header.dataset.menuOpen === "true" || (!visible && header.matches(":focus-within"))) return;
          const shouldHide = !visible;
          if (shouldHide === headerHidden) return;
          headerHidden = shouldHide;
          gsap.to(header, {
            autoAlpha: visible ? 1 : 0,
            yPercent: visible ? 0 : -140,
            duration: visible ? 0.35 : 0.3,
            ease: visible ? "power3.out" : "power2.in",
            overwrite: "auto",
          });
        };

        const updateScroll = (instance: Lenis) => {
          ScrollTrigger.update();
          if (instance.scroll < 80 || instance.direction === -1) {
            setHeaderVisible(true);
          } else if (instance.direction === 1) {
            setHeaderVisible(false);
          }
        };
        const raf = (time: number) => lenis.raf(time * 1000);
        const scrollToTop = (event: Event) => {
          event.preventDefault();
          lenis.scrollTo(0);
        };
        lenis.on("scroll", updateScroll);
        gsap.ticker.add(raf);
        window.addEventListener("mr-bill:scroll-top", scrollToTop);
        cleanups.push(() => {
          window.removeEventListener("mr-bill:scroll-top", scrollToTop);
          gsap.ticker.remove(raf);
          lenis.off("scroll", updateScroll);
          lenis.destroy();
        });

        const playHero = () => {
          heroEntrance?.kill();
          heroEntrance = gsap.fromTo(heroItems, {
            y: 16,
            autoAlpha: 0,
            scale: 0.94,
            filter: "blur(8px)",
          }, {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.72,
            stagger: 0.12,
            ease: "power3.out",
            overwrite: "auto",
          });
        };
        if (heroItems.length) {
          playHero();
          const replayHero = () => {
            if (window.scrollY > 0) {
              lenis.scrollTo(0, { onComplete: playHero });
            } else {
              playHero();
            }
          };
          window.addEventListener("mr-bill:replay-intro", replayHero);
          cleanups.push(() => {
            window.removeEventListener("mr-bill:replay-intro", replayHero);
            heroEntrance?.kill();
            gsap.set(heroItems, { clearProps: "opacity,visibility,transform,filter" });
          });
        }

        gsap.to("[data-logo-scroll]", {
          y: () => window.innerHeight * 0.4,
          scale: 1.4,
          filter: "blur(10px)",
          opacity: 0.35,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-home-stage]",
            start: "top top",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        gsap.utils.toArray<HTMLElement>(
          "[data-reveal], .landing-explore-intro, .landing-section-heading, .plan, .pricing-note, .community > *, .landing-footer",
        ).forEach((element) => {
          gsap.fromTo(element, { y: 24, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: "power2.out",
            clearProps: "transform,opacity",
            immediateRender: false,
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          });
        });

        gsap.utils.toArray<HTMLElement>(".landing-card-top img").forEach((image) => {
          gsap.fromTo(image, { rotation: -45, scale: 0.8 }, {
            rotation: 360,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: image.closest(".landing-card"),
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          });
        });

        const landing = document.querySelector<HTMLElement>("[data-landing]");
        gsap.utils.toArray<HTMLElement>("[data-creature]").forEach((creature, index) => {
          if (!landing || getComputedStyle(creature).display === "none") return;
          const depth = Number(creature.dataset.depth) || 0.5;
          const sprite = creature.firstElementChild;
          const direction = index % 2 ? 1 : -1;

          // Scroll-driven drift: deeper creatures travel further and turn more.
          gsap.fromTo(creature, { y: -depth * 160 * direction }, {
            y: depth * 160 * direction,
            ease: "none",
            scrollTrigger: { trigger: landing, start: "top bottom", end: "bottom top", scrub: 0.6 + depth },
          });

          if (!sprite) return;
          gsap.fromTo(sprite, { scale: 0, opacity: 0, rotation: direction * 40 }, {
            scale: 1,
            opacity: 1,
            rotation: 0,
            duration: 0.9,
            ease: "back.out(1.7)",
            immediateRender: false,
            scrollTrigger: { trigger: creature, start: "top 92%", once: true },
          });
          // Idle wander so they keep moving between scroll updates.
          gsap.to(sprite, {
            x: direction * (10 + depth * 22),
            y: -direction * (6 + depth * 14),
            duration: 2.4 + depth * 2.6,
            delay: (index % 7) * 0.2,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          });
        });

        if (document.querySelector("[data-site-footer]")) {
          gsap.from("[data-footer-main]", {
            y: 28,
            opacity: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: { trigger: "[data-site-footer]", start: "top 90%", once: true },
          });
        }

        gsap.utils.toArray<HTMLElement>("[data-magnetic-link]").forEach((link) => {
          const xTo = gsap.quickTo(link, "x", { duration: 0.32, ease: "power3.out" });
          const yTo = gsap.quickTo(link, "y", { duration: 0.32, ease: "power3.out" });
          const move = (event: PointerEvent) => {
            const bounds = link.getBoundingClientRect();
            xTo((event.clientX - bounds.left - bounds.width / 2) * 0.12);
            yTo((event.clientY - bounds.top - bounds.height / 2) * 0.18);
          };
          const reset = () => {
            xTo(0);
            yTo(0);
          };
          link.addEventListener("pointermove", move);
          link.addEventListener("pointerleave", reset);
          cleanups.push(() => {
            link.removeEventListener("pointermove", move);
            link.removeEventListener("pointerleave", reset);
            gsap.killTweensOf(link);
          });
        });

        return () => cleanups.forEach((cleanup) => cleanup());
      });

      return () => motion.revert();
    });

    return () => context.revert();
  }, []);

  return null;
}
