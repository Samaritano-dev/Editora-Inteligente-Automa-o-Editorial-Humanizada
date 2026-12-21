"use client";
import { useState } from "react";

type Data = { author: string; manuscripts: { title: string; status: string; trackingCode: string }[]; statements: { id: string; period: string; payableCents: number }[] };

export default function Portal() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("token")).trim();
    const res = await fetch("/api/portal", { headers: { authorization: `Bearer ${token}` } });
    if (res.ok) { setData(await res.json()); setErr(""); } else setErr("Link de acesso inválido.");
  }
  return (
    <>
      <h1>Área do autor</h1>
      {!data && (
        <form onSubmit={go}>
          <label htmlFor="token">Código de acesso (enviado pela editora)</label>
          <input id="token" name="token" type="password" autoComplete="off" required />
          <button type="submit">Entrar</button>
        </form>
      )}
      {err && <p role="alert">{err}</p>}
      {data && (
        <>
          <p>Olá, {data.author}.</p>
          <h2>Seus originais</h2>
          <table><tbody>{data.manuscripts.map((m) => <tr key={m.trackingCode}><td>{m.title}</td><td>{m.status}</td></tr>)}</tbody></table>
          <h2>Direitos autorais</h2>
          <table><tbody>{data.statements.map((s) => <tr key={s.id}><td>{s.period}</td><td>R$ {(s.payableCents / 100).toFixed(2).replace(".", ",")}</td></tr>)}</tbody></table>
        </>
      )}
    </>
  );
}
