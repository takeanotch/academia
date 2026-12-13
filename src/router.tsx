import { Suspense, lazy, useMemo, type ComponentType } from "react";
import { createBrowserRouter, useParams, type RouteObject } from "react-router-dom";
import RootLayout from "@/app/layout";
import NotFound from "@/app/not-found";
import RouteError from "@/app/error";
import { PageLoader } from "@/components/ui/feedback";

/**
 * Routage par fichiers, comme avant : chaque src/app/**\/page.tsx devient une route.
 *  - (groupe)  : dossier de regroupement (sans segment d'URL), son layout.tsx enveloppe les pages
 *  - [param]   : paramètre d'URL
 */
type Mod = { default: ComponentType<Record<string, unknown>> };
const pages = import.meta.glob<Mod>("./app/**/page.tsx");
const layouts = import.meta.glob<Mod>("./app/**/layout.tsx", { eager: true });

/** `use(params)` de React 19 accepte une promesse déjà résolue si on lui indique son état. */
function resolved<T>(value: T): Promise<T> {
  return Object.assign(Promise.resolve(value), { status: "fulfilled" as const, value });
}

function lazyPage(loader: () => Promise<Mod>) {
  const Page = lazy(loader);
  return function PageHost() {
    const raw = useParams();
    const key = JSON.stringify(raw);
    const params = useMemo(() => resolved({ ...raw }), [key]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
      <Suspense fallback={<PageLoader />}>
        <Page params={params} />
      </Suspense>
    );
  };
}

interface Node {
  segment: string;
  children: Map<string, Node>;
  page?: () => Promise<Mod>;
  layout?: ComponentType;
}
const newNode = (segment: string): Node => ({ segment, children: new Map() });

const root = newNode("");
const toSeg = (s: string) => (s.startsWith("[") && s.endsWith("]") ? ":" + s.slice(1, -1) : s);

for (const [file, loader] of Object.entries(pages)) {
  const parts = file.replace("./app/", "").split("/").slice(0, -1); // sans « page.tsx »
  let n = root;
  for (const p of parts) {
    if (!n.children.has(p)) n.children.set(p, newNode(p));
    n = n.children.get(p)!;
  }
  n.page = loader;
}
for (const [file, mod] of Object.entries(layouts)) {
  const parts = file.replace("./app/", "").split("/").slice(0, -1);
  if (!parts.length) continue; // layout racine : géré à part
  let n = root;
  for (const p of parts) {
    if (!n.children.has(p)) n.children.set(p, newNode(p));
    n = n.children.get(p)!;
  }
  n.layout = mod.default as ComponentType;
}

function build(n: Node): RouteObject[] {
  const out: RouteObject[] = [];
  for (const child of n.children.values()) {
    const isGroup = child.segment.startsWith("(");
    const path = isGroup ? undefined : toSeg(child.segment);
    const kids = build(child);
    if (child.page) {
      const Page = lazyPage(child.page);
      kids.unshift({ index: true, element: <Page /> });
    }
    if (isGroup || child.layout) {
      const Layout = child.layout;
      out.push({ path, element: Layout ? <Layout /> : undefined, children: kids });
    } else {
      // dossier simple : la page est la route d'index, les sous-dossiers sont ses enfants
      out.push({ path, children: kids });
    }
  }
  return out;
}

const routes: RouteObject[] = [];
if (root.page) {
  const Home = lazyPage(root.page);
  routes.push({ index: true, element: <Home /> });
}
routes.push(...build(root), { path: "*", element: <NotFound /> });

export const router = createBrowserRouter([{ element: <RootLayout />, errorElement: <RouteError />, children: routes }]);
