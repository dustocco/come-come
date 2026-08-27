import { redirect } from "next/navigation";

import { NoHouseholdNotice } from "@/components/screen";
import { TabBar } from "@/components/tab-bar";
import { NaoAutenticadoError, SemCasaError, getSessionScope } from "@/lib/db/session";

/**
 * Casco das telas autenticadas.
 *
 * Resolve o escopo da sessão uma vez, aqui, em vez de cada tela redescobrir a
 * casa. Se a conta não tiver casa, troca o conteúdo pelo aviso: a alternativa
 * seria quatro telas vazias sem explicação, porque a RLS nega devolvendo zero
 * linhas em vez de erro.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  let hasHousehold = true;

  try {
    await getSessionScope();
  } catch (error) {
    if (error instanceof NaoAutenticadoError) redirect("/login");
    if (error instanceof SemCasaError) hasHousehold = false;
    else throw error;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <main
        className="mx-auto w-full max-w-lg flex-1 px-5 pt-8"
        style={{ paddingBottom: "calc(var(--tab-bar-height) + 1.5rem)" }}
      >
        {hasHousehold ? children : <NoHouseholdNotice />}
      </main>
      <TabBar />
    </div>
  );
}
