"use client";
import { useState } from "react";

export default function Publicar() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/manuscripts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json();
    setMsg(res.ok ? { ok: true, text: `Recebido! Guarde seu código de acompanhamento: ${data.trackingCode}` }
                  : { ok: false, text: "Confira os campos: a sinopse precisa de 50+ caracteres e o trecho de 200+." });
  }
  return (
    <>
      <h1>Enviar original</h1>
      <form onSubmit={submit}>
        <label htmlFor="name">Nome</label><input id="name" name="name" required />
        <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required />
        <label htmlFor="title">Título</label><input id="title" name="title" required />
        <label htmlFor="genre">Gênero</label><input id="genre" name="genre" />
        <label htmlFor="synopsis">Sinopse</label><textarea id="synopsis" name="synopsis" rows={4} required minLength={50} />
        <label htmlFor="excerpt">Trecho (primeiro capítulo ou ~3 páginas)</label><textarea id="excerpt" name="excerpt" rows={10} required minLength={200} />
        <button type="submit">Enviar</button>
      </form>
      {msg && <p role="status" className="card">{msg.text}</p>}
    </>
  );
}
