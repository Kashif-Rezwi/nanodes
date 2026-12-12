import { Brand } from "@/components/brand";
import { Mark } from "@/components/brand-mark";
import { GlyphDisplay } from "@/components/glyph-display";
import { Playground } from "@/components/playground";
import { CodeBlock } from "@/components/code-block";
import { Button, Icon, MetaLabel } from "@/components/ui";
import { docs, example, packageUrl, repository, setupCommands } from "@/lib/content";

export default function Home() {
  return (
    <>
      <header className="site-header" id="top">
        <div className="container navigation">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#playground">Playground</a>
            <a href="#how-it-works" data-nav-secondary>How it works</a>
            <a href={packageUrl} data-nav-secondary>npm</a>
            <a href={repository}>GitHub</a>
          </nav>
          <Button
            href={docs}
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
                <a className="text-link" href={docs}>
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
        <section
          className="section container"
          id="playground"
          aria-labelledby="playground-title"
        >
          <Playground />
        </section>
        <section
          className="section container"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <div className="section-heading">
            <div>
              <MetaLabel uppercase className="section-kicker">
                HOW IT WORKS
              </MetaLabel>
              <h2 id="how-title">From content to motion.</h2>
            </div>
            <a className="text-link" href={`${repository}#prepare-content`}>
              Explore the API <Icon name="arrow-right" />
            </a>
          </div>
          <div className="how-layout">
            <ol className="how-steps">
              <li>
                <MetaLabel tone="brand" className="step-number" aria-hidden="true">
                  01
                </MetaLabel>
                <div>
                  <h3>Prepare your frames</h3>
                  <p>
                    Use text, filled SVG paths, or both. Nanodes converts your
                    content into glyphs.
                  </p>
                </div>
              </li>
              <li>
                <MetaLabel tone="brand" className="step-number" aria-hidden="true">
                  02
                </MetaLabel>
                <div>
                  <h3>Mount your display</h3>
                  <p>
                    Pass the frames to a host element. Set the color, size, and
                    glow to suit your site.
                  </p>
                </div>
              </li>
              <li>
                <MetaLabel tone="brand" className="step-number" aria-hidden="true">
                  03
                </MetaLabel>
                <div>
                  <h3>Make it move</h3>
                  <p>
                    Cycle automatically or advance on click. Reduced motion is
                    respected automatically.
                  </p>
                </div>
              </li>
            </ol>
            <div className="example-block">
              <CodeBlock
                title="hello.js"
                code={example}
                language="javascript"
                label="JavaScript usage example"
              />
              <p className="example-note">
                Add <code>{'<div id="display"></div>'}</code> to your page and
                include <code>nanodes/styles.css</code>.
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="closing-screen" id="get-started">
        <section
          className="get-started container"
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
              <Button href={docs} variant="primary" size="lg">
                Read the docs <Icon name="arrow-right" />
              </Button>
              <a className="text-link" href={repository}>
                View source <Icon name="arrow-right" />
              </a>
            </div>
          </div>
          <div className="setup-block">
            <CodeBlock
              title="Install Nanodes"
              code={setupCommands}
              language="shell"
              label="Setup commands"
            />
            <p className="example-note">
              Zero runtime dependencies. TypeScript included.{" "}
              <a className="text-link" href={repository + "/blob/main/docs/integrations.md"}>
                Framework recipes <Icon name="arrow-right" />
              </a>
            </p>
          </div>
        </section>
        <div className="site-footer container">
          <Brand />
          <p className="creator">
            Built by <a href="https://github.com/Kashif-Rezwi">Kashif Rezwi</a>
          </p>
          <nav className="footer-links" aria-label="Footer navigation">
            <a href={docs}>Docs</a>
            <a href={packageUrl}>npm</a>
            <a href={repository}>GitHub</a>
            <a href={`${repository}/blob/main/LICENSE`}>MIT License</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
