import { AddPantryItem } from "@/components/pantry/add-pantry-item";
import { PantryItemCard } from "@/components/pantry/pantry-item-card";
import { EmptyState, ScreenHeader } from "@/components/screen";
import {
  listDurationInsights,
  listPantryItems,
  type DurationInsight,
  type PantryItem,
} from "@/lib/db/pantry";

export const metadata = { title: "Dispensa | Come Come" };

export default async function PantryPage() {
  const [groups, insights] = await Promise.all([
    listPantryItems(),
    listDurationInsights(),
  ]);

  const total =
    groups.inUse.length + groups.inStock.length + groups.history.length;

  return (
    <>
      <ScreenHeader
        title="Dispensa"
        subtitle="O que tem em casa, e quanto tempo cada coisa dura."
      />

      <AddPantryItem />

      {total === 0 ? (
        <EmptyState
          title="Dispensa vazia"
          description="Cada linha é uma embalagem, não um tipo de alimento. Dois toques fecham o ciclo: abri e acabou. É deles que sai quanto tempo o pacote durou."
        />
      ) : (
        <div className="flex flex-col gap-8">
          <Section title="Em uso" items={groups.inUse} empty="Nada aberto agora." />
          <Section
            title="No estoque"
            items={groups.inStock}
            empty="Nada fechado esperando na prateleira."
          />
          {insights.length > 0 ? <Insights insights={insights} /> : null}
          <Section
            title="Histórico"
            items={groups.history}
            empty="Nenhum pacote fechou o ciclo ainda."
            collapsed
          />
        </div>
      )}
    </>
  );
}

function Section({
  title,
  items,
  empty,
  collapsed,
}: {
  title: string;
  items: PantryItem[];
  empty: string;
  collapsed?: boolean;
}) {
  if (items.length === 0) {
    return (
      <section>
        <SectionTitle title={title} count={0} />
        <p className="text-sm text-text-faint">{empty}</p>
      </section>
    );
  }

  const list = (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <PantryItemCard key={item.id} item={item} />
      ))}
    </ul>
  );

  // O histórico cresce para sempre e não é o que se abre o app para ver, então
  // vem fechado. `details` nativo evita um componente cliente só para guardar um
  // booleano.
  if (collapsed) {
    return (
      <section>
        <details>
          <summary className="mb-4 cursor-pointer list-none text-sm font-semibold tracking-wide text-text-muted uppercase">
            {title} ({items.length})
          </summary>
          {list}
        </details>
      </section>
    );
  }

  return (
    <section>
      <SectionTitle title={title} count={items.length} />
      {list}
    </section>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="mb-4 text-sm font-semibold tracking-wide text-text-muted uppercase">
      {title}
      {count > 0 ? ` (${count})` : ""}
    </h2>
  );
}

/**
 * Quanto cada alimento costuma durar.
 *
 * É o "auxiliando nas compras" do brief, e sai inteiro das colunas geradas do
 * banco. Sem estoque, sem saldo, sem débito por consumo: só a média dos ciclos
 * que já fecharam.
 */
function Insights({ insights }: { insights: DurationInsight[] }) {
  return (
    <section className="rounded-2xl bg-accent-soft p-4">
      <h2 className="text-sm font-semibold text-accent">Quanto costuma durar</h2>
      <ul className="mt-3 flex flex-col gap-1.5">
        {insights.map((row) => (
          <li key={row.name} className="text-sm text-text">
            <span className="font-medium">{row.name}</span>
            <span className="text-text-muted">
              {" "}
              rende {Math.round(row.avgDaysInUse)} dias em média, sobre{" "}
              {row.cycles} pacotes
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
