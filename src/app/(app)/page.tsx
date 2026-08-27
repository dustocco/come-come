import { EmptyState, ScreenHeader } from "@/components/screen";

export default function TodayPage() {
  const today = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <>
      <ScreenHeader
        title="Hoje"
        subtitle={today.charAt(0).toUpperCase() + today.slice(1)}
      />
      <EmptyState
        title="Nenhuma refeição no dia de hoje"
        description="Monte suas refeições no Planejamento e coloque elas no cronograma. Elas aparecem aqui com uma caixa para marcar."
        action={{ label: "Ir para o Planejamento", href: "/planejamento" }}
      />
    </>
  );
}
