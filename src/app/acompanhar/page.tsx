"use client";
import { useState } from "react";

const LABEL: Record<string, string> = {
  received: "Recebido", triage: "Em triagem", review: "Em avaliação", contract: "Contrato", editing: "Em edição",
  proofing: "Em provas", production: "Em produção", published: "Publicado", rejected: "Não selecionado", withdrawn: "Retirado",
};

export default function Acompanhar() {
  const [out, setOut] = useState<string>("");
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code")).trim();
    const res = await fetch(`/api/track/${encodeURIComponent(code)}`);
    const d = await res.json();
    setOut(res.ok ? `${d.title}: ${LABEL[d.status] ?? d.status}` : "Código não encontrado.");
  }
  return (
    <>
      <h1>Acompanhar envio</h1>
      <form onSubmit={go}>
        <label htmlFor="code">Código de acompanhamento</label><input id="code" name="code" required />
        <button type="submit">Consultar</button>
      </form>
      {out && <p role="status" className="card">{out}</p>}
    </>
  );
}
