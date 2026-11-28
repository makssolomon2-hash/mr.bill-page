"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import "./live-streams.css";

const filters = ["All", "Collabs", "Live Sets", "Remixes", "Singles", "Sound Design", "WIP"] as const;
type Filter = (typeof filters)[number];

function previewDetails(filename: string, index: number) {
  const name = filename.replace(/\.jpg$/i, "")
    .replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/%[0-9a-f]?(?=-\d+$|$)/i, "");
  const date = name.match(/^(\d{4}-\d{2}-\d{2}) - /)?.[1];
  const title = (date ? name.slice(13) : name).replace(/-/g, " ").trim();

  return {
    filename,
    title: /^mr(?:-\d+)?$/i.test(name) || !title ? `Stream preview ${index + 1}` : title,
    date,
  };
}

function matchesFilter(title: string, filter: Filter) {
  const name = title.toLowerCase();
  switch (filter) {
    case "All": return true;
    case "Collabs": return name.includes("&") || name.includes(",") || name.includes("collab");
    case "Live Sets": return name.includes("live set");
    case "Remixes": return name.includes("remix");
    case "Singles": return name.includes("single");
    case "Sound Design": return name.includes("sound design");
    case "WIP": return name.includes("wip");
  }
}

export default function LiveStreams({ previews }: { previews: string[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const grid = useRef<HTMLDivElement>(null);
  const entries = previews.map(previewDetails);
  const visible = entries.filter((entry) =>
    matchesFilter(entry.title, filter) &&
    `${entry.title} ${entry.date ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

  useEffect(() => {
    const container = grid.current;
    if (!container) return;
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      if (!("IntersectionObserver" in window)) return;
      const context = gsap.context(() => {}, container);
      const observer = new IntersectionObserver((items) => {
        const entering = items.filter((item) => item.isIntersecting).map((item) => item.target);
        entering.forEach((element) => observer.unobserve(element));
        if (entering.length) {
          context.add(() => {
            gsap.from(entering, {
              opacity: 0,
              y: 14,
              filter: "blur(3px)",
              duration: 0.55,
              stagger: { amount: Math.min(0.45, entering.length * 0.025) },
              ease: "power3.out",
              clearProps: "opacity,transform,filter",
            });
          });
        }
      }, { rootMargin: "0px 0px -3% 0px" });
      container.querySelectorAll(".stream-card").forEach((card) => observer.observe(card));
      return () => {
        observer.disconnect();
        context.revert();
      };
    });
    return () => motion.revert();
  }, [filter, query]);

  return (
    <main className="streams-page">
      <div className="streams-heading">
        <h1>Live Streams</h1>
        <label className="stream-search">
          <span className="sr-only">Search stream previews</span>
          <input type="search" placeholder={`Search ${previews.length} live streams...`} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      <div className="stream-toolbar">
        <div className="stream-filters" aria-label="Filter previews by filename">
          {filters.map((item) => (
            <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>
              {item === "All" ? item : `#${item}`}
            </button>
          ))}
        </div>
        <p aria-live="polite">{visible.length} previews</p>
      </div>
      <p className="stream-note">Image previews only. Filters use available filenames; playback is not available.</p>
      {visible.length ? (
        <div className="stream-grid" ref={grid}>
          {visible.map((entry) => (
            <article className="stream-card" key={entry.filename}>
              <div className="stream-image">
                <Image src={`/assets/livestrasms/${encodeURIComponent(entry.filename)}`} alt="" fill sizes="(max-width: 700px) 50vw, 160px" />
              </div>
              <h2 title={entry.title}>{entry.title}</h2>
              <p>{entry.date ? <time dateTime={entry.date}>{entry.date}</time> : "Archive preview"}</p>
            </article>
          ))}
        </div>
      ) : <p className="stream-empty">No previews match your search or filter.</p>}
    </main>
  );
}
