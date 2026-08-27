import { Suspense } from "react";

import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Entrar | Come Come" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            width={64}
            height={64}
            className="rounded-2xl"
          />
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Come Come
          </h1>
          <p className="text-sm text-text-muted">
            Refeições, planejamento e dispensa da casa.
          </p>
        </div>

        {/*
          O formulário lê ?proximo= da URL para voltar à tela pretendida depois
          do login, e useSearchParams() obriga um boundary de Suspense: sem ele
          a página inteira sai da pré-renderização estática.
        */}
        <Suspense fallback={<div className="h-64" />}>
          <LoginForm />
        </Suspense>

        <p className="mt-8 text-center text-xs leading-relaxed text-text-faint">
          Não há cadastro aberto. As contas são criadas à mão pelo painel do
          Supabase, e a recuperação de senha também.
        </p>
      </div>
    </main>
  );
}
