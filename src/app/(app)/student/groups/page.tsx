"use client";

import { Users2 } from "lucide-react";
import { PageHeader } from "@/components/ui/layout";
import { EmptyState, Loader } from "@/components/ui/feedback";
import { MyGroupRow, type MyGroup } from "@/components/groups/widgets";
import { OpenGroupList, type OpenGrouping } from "@/components/groups/join";
import { useQuery } from "@/hooks/use-query";
import { useRouter } from "@/lib/navigation";

/** Étudiant : groupes à choisir (libre choix) puis mes groupes de travail. */
export default function MyGroupsPage() {
  const router = useRouter();
  const { data } = useQuery<MyGroup[]>("/api/groups?mine=1", { live: ["groups"] });
  const { data: open, refetch } = useQuery<OpenGrouping[]>("/api/groups/open", { live: ["groups"] });

  return (
    <>
      <PageHeader title="Mes groupes" count={data?.length} description="Choisissez votre groupe quand l'enseignant en propose, puis retrouvez-le ici." />

      {!!open?.length && (
        <section className="mb-8 space-y-6">
          {open.map((gp) => (
            <div key={gp.id} className="border-l-4 pl-4" style={{ borderColor: gp.course_color || "var(--color-brand-500)" }}>
              <p className="text-xs font-medium text-muted">
                {gp.course_code} · {gp.course_name}
              </p>
              <h2 className="font-semibold">Choisissez votre groupe : {gp.title}</h2>
              {gp.description && <p className="mt-0.5 text-sm text-muted">{gp.description}</p>}
              <div className="mt-2">
                <OpenGroupList grouping={gp} onJoined={(id) => (refetch(), router.push(`/groups/${id}`))} />
              </div>
            </div>
          ))}
        </section>
      )}

      <section>
        {!!open?.length && <h2 className="mb-2 text-sm font-semibold">Mes groupes</h2>}
        {!data ? (
          <Loader label="Chargement des groupes…" className="py-16" />
        ) : !data.length ? (
          !open?.length && (
            <EmptyState icon={<Users2 className="h-5 w-5" />} title="Aucun groupe pour l'instant" description="Quand un enseignant crée des groupes pour votre cours, ils apparaissent ici." />
          )
        ) : (
          <div className="-mx-4 divide-y divide-line border-y border-line sm:mx-0">
            {data.map((g) => (
              <MyGroupRow key={g.id} g={g} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
