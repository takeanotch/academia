import { Suspense, lazy, type ComponentType, type ReactNode } from "react";

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;

/** Remplace `next/dynamic` : composant chargé à la demande (React.lazy + Suspense). */
export default function dynamic<P extends object>(loader: Loader<P>, opts?: { loading?: () => ReactNode; ssr?: boolean }) {
  const Lazy = lazy(async () => {
    const m = await loader();
    return { default: ("default" in (m as object) ? (m as { default: ComponentType<P> }).default : (m as ComponentType<P>)) as ComponentType<P> };
  });
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={opts?.loading ? opts.loading() : null}>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <Lazy {...(props as any)} />
      </Suspense>
    );
  };
}
