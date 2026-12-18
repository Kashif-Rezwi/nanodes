import { Brand } from "@/components/brand";
import { Mark } from "@/components/brand-mark";
import { ClosingGlyph } from "@/components/closing-glyph";
import { GlyphDisplay } from "@/components/glyph-display";
import { HowItWorks } from "@/components/how-it-works";
import { InstallBlock } from "@/components/install-block";
import { Playground } from "@/components/playground";
import { Button, Icon, MetaLabel } from "@/components/ui";
import { docs, packageUrl, repository } from "@/lib/content";

export default function Home() {
  return (
    <>
      <header className="site-header" id="top">
        <div className="container navigation">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#examples" data-nav-secondary>Examples</a>
            <a href="#playground">Playground</a>
            <a href="#how-it-works" data-nav-secondary>How it works</a>
            <a href={packageUrl} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab" data-nav-secondary>npm</a>
            <a href={repository} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">GitHub</a>
          </nav>
          <Button
            href={docs}
            target="_blank"
            rel="noopener noreferrer"
            aria-description="Opens in a new tab"
            variant="secondary"
            size="md"
            className="nav-docs"
          >
            Documentation <Icon name="arrow-right" />
          </Button>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="intro-screen">
          <section className="hero container" aria-labelledby="hero-title">
            <div className="hero-copy">
              <MetaLabel uppercase className="eyebrow">
                <Mark className="hero-brand-mark" size={16} />
                GLYPH ANIMATION FOR THE WEB
              </MetaLabel>
              <h1 id="hero-title">
                Small glyphs.
                <br />
                <span>Big personality.</span>
              </h1>
              <p className="hero-description">
                Turn text and SVG paths into glowing glyphs. Animate between
                them with a few lines of JavaScript.
              </p>
              <div className="hero-actions">
                <Button href="#playground" variant="primary" size="lg">
                  Try the playground <Icon name="arrow-right" />
                </Button>
                <a className="text-link" href={docs} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">
                  Read the docs <Icon name="arrow-right" />
                </a>
              </div>
            </div>
            <div className="hero-specimen">
              <GlyphDisplay />
            </div>
          </section>
          <section
            className="feature-strip container"
            aria-label="Library essentials"
          >
            <dl>
              <dt>Zero dependencies</dt>
              <dd>Just native browser APIs.</dd>
            </dl>
            <dl>
              <dt>Any framework</dt>
              <dd>Plain JavaScript. TypeScript included.</dd>
            </dl>
            <dl>
              <dt>Text + SVG</dt>
              <dd>Separate nodes. One shared grid.</dd>
            </dl>
          </section>
        </div>
        <Playground />
        <HowItWorks />
      </main>
      <footer className="closing-screen" id="get-started">
        <div className="closing-stage container stage-reveal">
          <ClosingGlyph />
          <section
            className="get-started"
            aria-labelledby="start-title"
          >
            <div className="get-started-copy">
              <MetaLabel uppercase className="section-kicker">
                GET STARTED
              </MetaLabel>
              <h2 id="start-title">
                Bring glyphs
                <br />
                to your site.
              </h2>
              <p>
                Install Nanodes, add your content, and create your first display.
              </p>
              <div className="hero-actions">
                <Button href={docs} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab" variant="primary" size="lg">
                  Read the docs <Icon name="arrow-right" />
                </Button>
                <a className="text-link" href={repository} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">
                  View source <Icon name="arrow-right" />
                </a>
              </div>
            </div>
            <div className="setup-block">
              <InstallBlock />
              <p className="example-note">
                Works with React, Vue, Svelte, and Astro.{" "}
                <a className="text-link" href={repository + "/blob/main/docs/integrations.md"} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">
                  Framework recipes <Icon name="arrow-right" />
                </a>
              </p>
            </div>
          </section>
        </div>
        <div className="site-footer container">
          <Brand />
          <p className="creator">
            Built by <a href="https://github.com/Kashif-Rezwi" target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">Kashif Rezwi</a>
          </p>
          <nav className="footer-links" aria-label="Footer navigation">
            <a href={docs} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">Docs</a>
            <a href={packageUrl} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">npm</a>
            <a href={repository} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">GitHub</a>
            <a href={`${repository}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">MIT License</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
