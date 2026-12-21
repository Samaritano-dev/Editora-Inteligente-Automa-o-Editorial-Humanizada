"use client";
import { useState } from "react";

type Row = { id: string; title: string; status: string; trackingCode: string };
const NEXT: Record<string, string[]> = {
  received: ["triage", "rejected"], triage: ["review", "rejected"], review: ["contract", "rejected"], contract: ["editing"],
  editing: ["proofing"], proofing: ["editing", "production"], production: ["published", "proofing"],
};

export default function Admin() {
  const [token, setToken] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  async function load() {
    const res = await fetch("/api/manuscripts", { headers });
    if (!res.ok) { setErr("Token inválido."); return; }
    setErr(""); setRows(await res.json());
  }
  async function move(id: string, to: string) {
    const res = await fetch(`/api/manuscripts/${id}`, { method: "PATCH", headers, body: JSON.stringify({ to }) });
    if (!res.ok) setErr((await res.json()).error); else await load();
  }
  return (
    <>
      <h1>Painel editorial</h1>
      <label htmlFor="tk">Token do painel</label>
      <input id="tk" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
      <button onClick={load}>Entrar</button>
      {err && <p role="alert">{err}</p>}
      {rows && (
        <table>
          <thead><tr><th>Título</th><th>Status</th><th>Mover para</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{r.title}</td><td>{r.status}</td>
              <td>{(NEXT[r.status] ?? []).map((s) => <button key={s} onClick={() => move(r.id, s)}>{s}</button>)}</td></tr>
          ))}</tbody>
        </table>
      )}
    </>
  );
}
