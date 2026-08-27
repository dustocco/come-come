import { EmptyState, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Dispensa | Come Come" };

export default function PantryPage() {
  return (
    <>
      <ScreenHeader
        title="Dispensa"
        subtitle="O que tem em casa, e quanto tempo cada coisa dura."
      />
      <EmptyState
        title="Dispensa vazia"
        description="Cada linha é uma embalagem, não um tipo de alimento. Marcar quando abriu e quando acabou é o que responde quanto tempo o pacote durou."
      />
    </>
  );
}
