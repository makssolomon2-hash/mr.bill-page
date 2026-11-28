import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { navigation } from "@/components/navigation";
import { SectionMotion } from "@/components/StarterExperience";
import LiveStreams from "@/components/LiveStreams";

const artwork: Record<string, { title: string; image: string }[]> = {
  "hca-feed": [
    { title: "Apophenia", image: "apophenia.webp" },
    { title: "Phantasmagoria", image: "phantasmagoria.webp" },
    { title: "The Recency Effect", image: "the-recency-effect.webp" },
  ],
  courses: [
    { title: "Apophenia", image: "apophenia.webp" },
    { title: "Phantasmagoria", image: "phantasmagoria.webp" },
    { title: "The Recency Effect", image: "the-recency-effect.webp" },
  ],
  "music-project-files": [
    { title: "Apophenia", image: "apophenia.webp" },
    { title: "Phantasmagoria", image: "phantasmagoria.webp" },
    { title: "Mechanomorphic", image: "mechanomorphic.jpg" },
    { title: "The Recency Effect", image: "the-recency-effect.webp" },
    { title: "Scribble", image: "scribble.webp" },
    { title: "IRL", image: "irl.webp" },
  ],
  "samples-racks-presets": [
    { title: "Apophenia", image: "apophenia.webp" },
    { title: "Pteroplex", image: "pteroplex.webp" },
    { title: "The Designer", image: "the-designer.webp" },
  ],
  podcast: [
    { title: "Mr. Bill", image: "mr.webp" },
    { title: "Phantasmagoria", image: "phantasmagoria.webp" },
    { title: "Apophenia", image: "apophenia.webp" },
  ],
  "tour-dates": [
    { title: "Infrasound 2026", image: "infrasound-2026.jpg" },
    { title: "Cervantes Denver", image: "cervantes-denver.webp" },
    { title: "Sonic Bloom 2014", image: "sonic-bloom-2014.webp" },
    { title: "Red Rocks 2021", image: "red-rocks-2021.webp" },
  ],
};

export function generateStaticParams() {
  return [...navigation.slice(1).map((item) => ({ section: item.href.slice(1) })), { section: "help" }];
}

async function getStreamPreviews() {
  "use cache";
  const files = await readdir(path.join(process.cwd(), "public", "assets", "livestrasms"));
  return files.filter((file) => file.toLowerCase().endsWith(".jpg"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = navigation.find((entry) => entry.href === `/${section}`);
  if (!item && section !== "help") notFound();

  if (section === "live-streams") {
    return <LiveStreams previews={await getStreamPreviews()} />;
  }

  return (
    <main className="section-page">
      <SectionMotion />
      <div className="section-heading">
        <p className="section-kicker">MR. BILL <span>/</span> {item?.label ?? "HELP & LEGAL"}</p>
        <h1>{item?.label ?? "Help & Legal"}</h1>
        <p>{item?.description ?? "Information and support for the Mr. Bill experience."}</p>
      </div>
      <div className="demo-card">
        <Image src={`/assets/media/media/images/${item?.icon ?? "privacy.png"}`} alt="" width={64} height={64} />
        <div>
          <span className="demo-label">FRONTEND DEMO</span>
          <h2>{item ? `${item.label} preview` : "More coming soon."}</h2>
          <p>{item ? "This is a visual preview. Content and functionality can be added here later." : "This is a preview page. Content and functionality can be added here later."}</p>
          <Link href="/">Back to home <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      {section === "courses" && (
        <section className="course-preview" aria-labelledby="course-preview-title">
          <Image src="/assets/images/theartof.png" alt="" width={64} height={64} />
          <div>
            <p className="section-kicker">COURSE COLLECTION <span>/</span> PREVIEW</p>
            <h2 id="course-preview-title">Learn Ableton Live</h2>
            <p>Explore a collection of advanced Ableton video tutorials. Course details and playback are not available in this demo.</p>
          </div>
        </section>
      )}
      {artwork[section] && (
        <section className="archive" aria-labelledby="archive-title">
          <div className="archive-heading">
            <div>
              <p className="section-kicker">VISUAL ARCHIVE <span>/</span> PREVIEW</p>
              <h2 id="archive-title">{section === "tour-dates" ? "Past event artwork" : "Artwork from the archive"}</h2>
            </div>
            <p>{section === "tour-dates" ? "Past event posters, not upcoming dates." : "A selection of artwork from the supplied collection."}</p>
          </div>
          <div className="archive-grid">
            {artwork[section].map((entry) => (
              <article className="archive-card" key={entry.image}>
                <div className="archive-image">
                  <Image src={`/assets/images/${entry.image}`} alt="" fill sizes="(max-width: 700px) 50vw, (max-width: 1200px) 33vw, 22vw" />
                </div>
                <h3>{entry.title}</h3>
                <p>ARTWORK PREVIEW</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
