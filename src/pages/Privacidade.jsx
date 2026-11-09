import React from "react";
import { Link } from "react-router-dom";

// Página pública exigida pelo Google para publicar o login. Não precisa de sessão.
const CONTATO = "isabellarvasconcelos@gmail.com";

export default function Privacidade() {
  return (
    <div className="min-h-screen bg-background px-4 py-12">
      <article className="mx-auto max-w-2xl space-y-6 text-foreground">
        <header className="space-y-2">
          <img src="/logo.svg" alt="PMO Connect" className="h-10 w-auto logo-claro" />
          <img src="/logo-branco.svg" alt="PMO Connect" className="h-10 w-auto logo-escuro" />
          <h1 className="text-3xl font-bold tracking-tight">Política de privacidade</h1>
          <p className="text-sm text-muted-foreground">Atualizada em 8 de novembro de 2026.</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">O que é o PMO Connect</h2>
          <p>
            O PMO Connect é um sistema do escritório de projetos para acompanhar projetos, riscos,
            cronogramas e custos. O acesso é feito somente com uma conta Google.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Dados que coletamos</h2>
          <p>Quando você entra com o Google, recebemos apenas:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>seu nome;</li>
            <li>seu endereço de e-mail;</li>
            <li>o identificador da sua conta Google.</li>
          </ul>
          <p>
            Não temos acesso à sua senha, ao Gmail, ao Drive, aos contatos ou a qualquer outro dado da
            sua conta Google.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Como usamos esses dados</h2>
          <p>
            Usamos esses dados só para identificar você no sistema, definir o seu perfil de acesso e
            registrar quem criou ou alterou cada informação. Não vendemos, não compartilhamos com
            terceiros e não usamos para publicidade.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Cookies</h2>
          <p>
            Usamos apenas cookies necessários para o login funcionar: um cookie temporário durante a
            entrada e um cookie de sessão que vale por até 7 dias ou até você sair. Não usamos cookies
            de rastreamento.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Onde os dados ficam</h2>
          <p>
            Os dados ficam em um banco de dados MongoDB Atlas e o sistema roda no Render. A conexão é
            sempre criptografada (HTTPS).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Seus direitos</h2>
          <p>
            Você pode pedir a qualquer momento uma cópia, a correção ou a exclusão dos seus dados,
            conforme a LGPD. Basta escrever para{" "}
            <a className="underline" href={`mailto:${CONTATO}`}>{CONTATO}</a>.
          </p>
        </section>

        <footer className="pt-4">
          <Link to="/login" className="text-sm underline text-muted-foreground">Voltar para o login</Link>
        </footer>
      </article>
    </div>
  );
}
