import React from "react";
import { LogIn } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import GoogleLogin from "@/components/GoogleLogin";
import { Link } from "react-router-dom";

export default function Login() {
  return (
    <AuthLayout
      icon={LogIn}
      title="Bem-vindo ao PMO Connect"
      subtitle="Sistema do escritório de projetos para acompanhar projetos, riscos, cronogramas e custos. Entre com sua conta Google."
      footer={
        <>
          Primeiro acesso? Entre com o Google e navegue como visitante,
          <br />
          com dados de demonstração. Nada do que você fizer é gravado.
          <br />
          <Link to="/privacidade" className="underline">Política de privacidade</Link>
        </>
      }
    >
      <GoogleLogin onSuccess={() => { window.location.href = "/"; }} />
    </AuthLayout>
  );
}
