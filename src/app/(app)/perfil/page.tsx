import { EmptyState, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Perfil | Come Come" };

export default function ProfilePage() {
  return (
    <>
      <ScreenHeader
        title="Perfil"
        subtitle="Seus dados e sua meta nutricional."
      />
      <EmptyState
        title="Perfil ainda não preenchido"
        description="Altura, peso, idade e nível de atividade geram a meta diária de calorias e macros. Peso é histórico: cada medição vira uma linha."
      />
    </>
  );
}
