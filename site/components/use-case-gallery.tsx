import { Button, Icon, MetaLabel } from "@/components/ui";
import { galleryExamples, type GalleryExample } from "@/lib/playground/gallery";
import { PortfolioStack } from "./portfolio-stack";
import styles from "./use-case-gallery.module.css";

export function UseCaseGallery({ onOpen }: { onOpen: (example: GalleryExample) => void }) {
  return (
    <section id="examples" className={styles.gallery} aria-labelledby="use-cases-title">
      {galleryExamples.map((example, index) => {
        const isFirst = index === 0;
        const isReverse = example.id === "saturn";
        return (
          <div key={example.id} className={`${styles.stageBand} ${isFirst ? "band-deep" : ""}`}>
            <div className={`container ${styles.stageInner} stage-reveal`}>
              {isFirst && (
                <div className={`section-heading ${styles.galleryHeading}`}>
                  <div>
                    <MetaLabel uppercase className="section-kicker">USE CASES</MetaLabel>
                    <h2 id="use-cases-title">See what glyphs can do.</h2>
                  </div>
                </div>
              )}
              <section
                className={`${styles.example} ${isReverse ? styles.exampleReverse : ""}`}
                aria-labelledby={`gallery-title-${example.id}`}
              >
                <div className={styles.body}>
                  <h3 id={`gallery-title-${example.id}`}>{example.title}</h3>
                  <p>{example.description}</p>
                  <p className={styles.note}>{example.note}</p>
                  <Button
                    id={`gallery-open-${example.id}`}
                    size="md"
                    aria-label={`Open in playground — ${example.title}`}
                    onClick={() => onOpen(example)}
                  >
                    Open in playground <Icon name="arrow-right" />
                  </Button>
                </div>
                {example.id === "stack" ? <PortfolioPreview settings={example.settings} /> : <ReadmePreview />}
              </section>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function PortfolioPreview({ settings }: { settings: GalleryExample["settings"] }) {
  return (
    <div className={styles.specimen} role="group" aria-label="Portfolio homepage example">
      <div className={`glyph-dot-surface ${styles.portfolioCanvas}`}>
        <div className={styles.portfolioHeader}>
          <a
            className={styles.siteHandle}
            href="https://kashif-rezwi.github.io/"
            target="_blank"
            rel="noopener noreferrer"
            aria-description="Opens in a new tab"
          >
            kashif-rezwi.github.io
          </a>
          <span className={styles.siteNav} aria-hidden="true">
            <span>About</span>
            <span className={styles.midHide}>Skills</span>
            <span className={styles.compactHide}>Projects</span>
          </span>
        </div>
        <div className={styles.portfolioHero}>
          <div className={styles.stage}>
            <PortfolioStack settings={settings} />
          </div>
          <div className={styles.heroCopy}>
            <div className={styles.heroIdentity}>
              <p className={styles.heroTitle}>Kashif Rezwi</p>
              <p className={styles.role}>Full Stack Developer</p>
              <p className={styles.heroIntro}>
                Building scalable SaaS products end-to-end, from database to dashboard.
              </p>
            </div>
            <div className={styles.heroCue} aria-hidden="true">
              <span>— Projects</span>
              <span>— Contact</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReadmePreview() {
  return (
    <div className={styles.specimen} role="group" aria-label="GitHub README example">
      <div className={styles.repoHeader}>
        <span className={styles.repoPath}>
          <RepoIcon />
          <span>orbit-labs / <strong className={styles.repoName}>saturn-atlas</strong></span>
        </span>
        <span className={styles.visibilityBadge}>Public</span>
      </div>
      <div className={styles.readmeTabs}>
        <span className={styles.readmeTabActive}>
          <BookIcon />
          <span>README.md</span>
        </span>
        <span className={`${styles.readmeTabMuted} ${styles.compactHide}`} aria-hidden="true">MIT license</span>
      </div>
      <div className={styles.readmeBody}>
        <p className={styles.readmeTitle}>Saturn Atlas</p>
        <div className={styles.bannerFrame}>
          <div className={`glyph-dot-surface ${styles.bannerSurface}`}>
            <img
              src="/gallery/readme.webp"
              alt="Saturn’s rings and surrounding stars rendered as glyphs"
              width={1280}
              height={704}
              loading="eager"
              fetchPriority="low"
              decoding="async"
              className={styles.banner}
            />
          </div>
        </div>
        <p className={styles.readmeDescription}>
          A field guide to the ringed planet, with maps, moons, and mission notes.
        </p>
        <div className={styles.readmeMeta} aria-hidden="true">
          <span>v1.4.0</span>
          <span>MIT</span>
          <span>docs</span>
        </div>
        <div className={styles.readmeTeaser} aria-hidden="true">
          <p className={styles.readmeSubhead}>Quick start</p>
          <p className={styles.readmeSnippet}>npm i saturn-atlas</p>
        </div>
      </div>
    </div>
  );
}

function RepoIcon() {
  return (
    <svg className={styles.docIcon} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 2.5h8a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" />
      <path d="M5.5 2.5v11.5M7.75 6h2.75" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg className={styles.docIcon} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.25 3.25h4a1.75 1.75 0 0 1 1.75 1.75v8a1.25 1.25 0 0 0-1.25-1.25h-4.5Z" />
      <path d="M13.75 3.25h-4A1.75 1.75 0 0 0 8 5v8a1.25 1.25 0 0 1 1.25-1.25h4.5Z" />
    </svg>
  );
}
