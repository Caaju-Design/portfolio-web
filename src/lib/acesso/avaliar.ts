import "server-only";

import { cookies } from "next/headers";

import { SESSION_COOKIE, adminAuth, adminDb } from "@/lib/firebase/admin";

import { abrirPasses, type Politica } from "./contrato.ts";
import { COOKIE_PASSE, chaveDoPasse } from "./politica";
import { lerPedido, pedirAcesso } from "./pedidos";

/**
 * A AUTORIDADE do acesso à camada privada de um case (ADR-043). Roda no Server Component de
 * `/work/[slug]/deep`, antes de qualquer conteúdo restrito ser lido.
 *
 * Cada modo confere uma prova diferente, sempre no servidor:
 *   livre      → nada
 *   magic-link → sessão Firebase verificada (assinatura + revogação) + concessão no Firestore
 *   senha      → cookie de passe assinado pelo site, na época atual da política
 *   aprovacao  → sessão verificada + pedido `aprovado` pelo Sales, na época atual
 *
 * A época amarra tudo: quando a Manu muda o modo ou a senha no Sales (ou quer derrubar todo
 * mundo), a época sobe e toda concessão antiga deixa de valer na requisição seguinte.
 */

export type Veredito =
  | { tipo: "ver"; quem: string; via: Politica["modo"] }
  | { tipo: "entrar" } // mandar para /access (sem prova ainda)
  | { tipo: "aguardando" }
  | { tipo: "negado" };

async function sessao() {
  const valor = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!valor) return null;
  try {
    return await adminAuth().verifySessionCookie(valor, true);
  } catch {
    return null;
  }
}

export async function avaliarAcesso(slug: string, politica: Politica): Promise<Veredito> {
  switch (politica.modo) {
    case "livre":
      return { tipo: "ver", quem: "", via: "livre" };

    case "senha": {
      const chave = chaveDoPasse();
      if (!chave || !politica.senhaHash) return { tipo: "entrar" };
      const passe = abrirPasses((await cookies()).get(COOKIE_PASSE)?.value, chave).find(
        (p) => p.s === slug && p.e === politica.epoca,
      );
      return passe ? { tipo: "ver", quem: passe.m, via: "senha" } : { tipo: "entrar" };
    }

    case "magic-link": {
      const s = await sessao();
      if (!s) return { tipo: "entrar" };
      const dados = (await adminDb().collection("clientUsers").doc(s.uid).get()).data();
      const concessao = (dados?.acessos as Record<string, { epoca?: number }> | undefined)?.[slug];
      // Concessão de antes do ADR-043 (só o array) vale enquanto a época for 0.
      const legado = politica.epoca === 0 && ((dados?.caseAccess as string[] | undefined) ?? []).includes(slug);
      return concessao?.epoca === politica.epoca || legado
        ? { tipo: "ver", quem: s.email ?? "", via: "magic-link" }
        : { tipo: "entrar" };
    }

    case "aprovacao": {
      const s = await sessao();
      if (!s?.email) return { tipo: "entrar" };
      const pedido = await lerPedido(s.uid, slug);
      if (!pedido || pedido.epoca !== politica.epoca) {
        // Já provou o e-mail (talvez por outro case): abre o pedido direto, sem outro link.
        const status = await pedirAcesso({ uid: s.uid, email: s.email, caseSlug: slug, epoca: politica.epoca });
        return status === "aprovado" ? { tipo: "ver", quem: s.email, via: "aprovacao" } : { tipo: "aguardando" };
      }
      if (pedido.status === "aprovado") return { tipo: "ver", quem: s.email, via: "aprovacao" };
      if (pedido.status === "pendente") {
        // Reenvia ao Sales se a primeira tentativa não chegou (OS fora do ar).
        await pedirAcesso({ uid: s.uid, email: s.email, caseSlug: slug, epoca: politica.epoca });
        return { tipo: "aguardando" };
      }
      return { tipo: "negado" };
    }

    default:
      return { tipo: "negado" };
  }
}
