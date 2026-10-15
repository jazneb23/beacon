import { Suspense, type ReactElement } from "react";

import { LiveHealthBoard } from "../components/dashboard/LiveHealthBoard";

export default function Home(): ReactElement {
  // Suspense boundary is required because the board reads filter state from the URL.
  return (
    <Suspense>
      <LiveHealthBoard />
    </Suspense>
  );
}
