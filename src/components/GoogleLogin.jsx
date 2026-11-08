import { useEffect, useRef, useState } from "react";
import { api } from "@/api/client";

// Botão oficial "Continuar com Google" (Google Identity Services), no mesmo fluxo do Kroma:
// 1) pede um desafio à API (nonce + CSRF); 2) o Google devolve um token assinado com esse nonce;
// 3) a API confere o token e cria a sessão no cookie.

let googleScript;
function loadGoogleScript() {
  googleScript ??= new Promise((resolve, reject) => {
    if (window.google) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleScript = undefined;
      reject(new Error("Não foi possível carregar o login Google."));
    };
    document.head.append(script);
  });
  return googleScript;
}

export default function GoogleLogin({ onSuccess }) {
  const element = useRef(null);
  const [challenge, setChallenge] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const loadChallenge = () =>
    api.auth.challenge().then(setChallenge).catch((e) => setError(e.message));

  useEffect(() => {
    if (clientId) loadChallenge();
  }, [clientId]);

  // Guarda sempre a versão mais nova do callback, porque o Google chama a função registrada.
  const submit = useRef();
  submit.current = async (credential) => {
    setPending(true);
    setError("");
    try {
      await api.auth.loginWithGoogle(credential);
      onSuccess?.();
    } catch (e) {
      setError(e.message);
      loadChallenge(); // o desafio é de uso único
    } finally {
      setPending(false);
    }
  };

  useEffect(() => {
    if (!challenge) return;
    let active = true;
    loadGoogleScript()
      .then(() => {
        if (!active || !element.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce: challenge.nonce,
          auto_select: false,
          callback: ({ credential }) => submit.current(credential),
        });
        element.current.replaceChildren();
        window.google.accounts.id.renderButton(element.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          width: 300,
        });
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [challenge, clientId]);

  if (!clientId) {
    return (
      <p role="alert" className="text-sm text-destructive text-center">
        Login com Google não configurado. Defina VITE_GOOGLE_CLIENT_ID no arquivo .env.local.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div ref={element} className="min-h-11 flex justify-center" />
      {pending && (
        <p className="text-sm text-muted-foreground text-center" role="status">
          Entrando…
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive text-center">
          {error}
        </p>
      )}
    </div>
  );
}
