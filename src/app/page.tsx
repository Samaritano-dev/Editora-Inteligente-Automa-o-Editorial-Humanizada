import Link from "next/link";
import { publisher } from "@/config/publisher";

export default function Home() {
  return (
    <>
      <h1>{publisher.name}</h1>
      <p>{publisher.tagline}</p>
      <div className="card">
        <h2>Tem um original?</h2>
        <p>Envie sua obra. A triagem inicial é assistida por IA, mas toda decisão editorial é de uma pessoa.</p>
        <Link href="/publicar">Enviar original</Link>
      </div>
      <div className="card"><Link href="/catalogo">Ver o catálogo</Link></div>
    </>
  );
}
