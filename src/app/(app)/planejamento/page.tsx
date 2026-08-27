import { EmptyState, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Planejamento | Come Come" };

export default function PlanningPage() {
  return (
    <>
      <ScreenHeader
        title="Planejamento"
        subtitle="Monte as refeições e distribua elas na semana."
      />
      <EmptyState
        title="Nenhuma refeição cadastrada"
        description="Uma refeição é uma receita reusável: nome, posição no dia e a lista de alimentos que a compõem. Os macros saem somados dos itens."
      />
    </>
  );
}
