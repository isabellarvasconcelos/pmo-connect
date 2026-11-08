import React from "react";
import { LogIn } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import GoogleLogin from "@/components/GoogleLogin";

export default function Login() {
  return (
    <AuthLayout
      icon={LogIn}
      title="Bem-vindo ao PMO Connect"
      subtitle="Entre com sua conta Google para acessar o sistema"
      footer={
        <>
          Primeiro acesso? Entre com o Google e solicite acesso.
          <br />
          O administrador libera seu perfil.
        </>
      }
    >
      <GoogleLogin onSuccess={() => { window.location.href = "/"; }} />
    </AuthLayout>
  );
}
