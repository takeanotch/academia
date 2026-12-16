"use client";

import { use, type ComponentType } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { Card } from "@/components/ui/layout";
import { Button } from "@/components/ui/button";
import { EmptyState, PageLoader } from "@/components/ui/feedback";
import { AppIcon } from "@/components/apps/app-icon";
import { CmdTerminal } from "@/components/apps/cmd/cmd-terminal";
import dynamic from "next/dynamic";
import { useUser } from "@/components/shell/app-shell";
import { useQuery } from "@/hooks/use-query";
import type { AppDef } from "@/lib/apps";

// Jeu 3D (three.js) : chargé seulement dans le navigateur, jamais rendu côté serveur
const LaptopApp = dynamic(() => import("@/components/apps/laptop/laptop-app").then((m) => m.LaptopApp), {
  ssr: false,
  loading: () => <PageLoader label="Chargement du jeu 3D…" />,
});

/** Composant de chaque application (clé du catalogue → composant). */
const APP_COMPONENTS: Record<string, ComponentType<{ username: string; appKey: string }>> = {
  cmd: CmdTerminal,
  laptop: LaptopApp,
};

export default function AppPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = use(params);
  const me = useUser();
  const { data } = useQuery<AppDef[]>("/api/apps", { live: ["apps"] });
  const app = data?.find((a) => a.key === key);
  const Comp = APP_COMPONENTS[key];

  if (!data) return <PageLoader label="Ouverture de l’application…" />;
  if (!app || !Comp)
    return (
      <Card>
        <EmptyState
          icon={<Lock className="h-5 w-5" />}
          title="Application indisponible"
          description="Cette application n’est pas activée pour votre promotion, ou elle a été désactivée."
          action={
            <Link href="/apps">
              <Button size="sm">Voir mes applications</Button>
            </Link>
          }
        />
      </Card>
    );

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <Link href="/apps" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted hover:bg-hover hover:text-fg" title="Applications">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <AppIcon app={app} size={36} />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{app.name}</h1>
          <p className="truncate text-sm text-muted">{app.description}</p>
        </div>
      </div>
      <Comp username={me.username} appKey={app.key} />
    </>
  );
}
