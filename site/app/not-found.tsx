import { Button, Icon, MetaLabel } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="not-found container">
      <MetaLabel uppercase tone="brand" className="section-kicker">
        404
      </MetaLabel>
      <h1>This frame is empty.</h1>
      <p>The page you&apos;re looking for isn&apos;t here.</p>
      <Button href="/" variant="primary" size="lg">
        Back to Nanodes <Icon name="arrow-right" />
      </Button>
    </main>
  );
}
