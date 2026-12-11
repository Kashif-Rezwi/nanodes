import Link from "next/link";
import { Icon, MetaLabel } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="not-found container">
      <MetaLabel uppercase tone="brand" className="section-kicker">
        404
      </MetaLabel>
      <h1>This frame is empty.</h1>
      <p>The page you&apos;re looking for isn&apos;t here.</p>
      <Link className="ui-button" data-variant="primary" data-size="lg" href="/">
        Back to Nanodes <Icon name="arrow-right" />
      </Link>
    </main>
  );
}
