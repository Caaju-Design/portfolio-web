"use client";

import { useState, type MouseEvent } from "react";
import { GoogleAuthProvider, signInWithPopup, signOut, type UserCredential } from "firebase/auth";

import { FilmeOriginkit } from "./FilmeOriginkit";
import { LogoDoGoogle } from "./LogoDoGoogle";
import { PalcoDeEntrada } from "./PalcoDeEntrada";
import { portinariAuth } from "@/lib/firebase/client";

/**
 * A tela de entrada do Portinari, reproduzida dentro do /lab. (ADR-031)
 *
 * O GOOGLE ABRE AQUI, E A SESSÃO NASCE LÁ (ADR-032, 27/10)
 * A Manu pediu que o "Entrar com Google" abrisse o Google na hora. A sessão
 * do Firebase fica presa ao endereço onde o login acontece, então o popup
 * abre aqui com o Firebase DO PORTINARI, o portfólio pega o ID token do
 * Google, sai da própria sessão na hora e entrega o token ao login de lá no
 * fragmento (`#google=`). Lá ele vira sessão do Portinari, e o segundo fator
 * continua sendo cobrado lá (ADR-0068 do Portinari).
 *
 * Sem a configuração do Firebase do Portinari, ou se o popup falhar por
 * outro motivo que não "fechou a janela", o botão volta a ser o link.
 *
 * 🔴 NENHUMA SENHA PASSA POR AQUI. Os campos de e-mail e senha do Portinari
 *    aparecem como DESENHO — são links com cara de campo, não <input>. Campo
 *    de senha de verdade num site que não é o do produto é exatamente o
 *    formato de um phishing, e treinaria o time a digitar a senha do
 *    Portinari fora do Portinari. Clicar em qualquer um leva ao login real.
 *
 * 🔴 O FUNDO É O DO PORTINARI DE HOJE: o "Prism Film" da Originkit, licenciado
 *    para a conta do ADM. Ele mora só no repositório privado; no espelho
 *    público vira o filme próprio da Caáju. Ver `FilmeOriginkit`. (ADR-032)
 */

const DESTINO = "https://portinari.caaju.com.br/auth/login";

/** O ID token do Google, do sucesso ou do `auth/multi-factor-auth-required` — que é sucesso. */
function tokenDoGoogle(resultado: UserCredential | unknown, deErro: boolean): string | null {
  const credencial = deErro
    ? GoogleAuthProvider.credentialFromError(resultado as Parameters<typeof GoogleAuthProvider.credentialFromError>[0])
    : GoogleAuthProvider.credentialFromResult(resultado as UserCredential);
  return credencial?.idToken ?? null;
}

export function PortinariScreen() {
  const [ocupado, setOcupado] = useState(false);

  async function entrarComGoogle(evento: MouseEvent<HTMLAnchorElement>) {
    const auth = portinariAuth();
    if (auth === null) return; // sem configuração: o <a> segue sozinho
    evento.preventDefault();
    setOcupado(true);
    let token: string | null = null;
    try {
      token = tokenDoGoogle(await signInWithPopup(auth, new GoogleAuthProvider()), false);
    } catch (e) {
      const codigo = (e as { code?: string }).code ?? "";
      if (codigo === "auth/popup-closed-by-user" || codigo === "auth/cancelled-popup-request") {
        setOcupado(false);
        return;
      }
      // Com segundo fator o SDK rejeita DEPOIS do Google — o token está no erro, e o fator é
      // cobrado lá. Qualquer outro erro: o token sai nulo e a pessoa vai para o login de lá.
      token = codigo === "auth/multi-factor-auth-required" ? tokenDoGoogle(e, true) : null;
    }
    // A sessão do Portinari não fica no endereço do portfólio nem por um instante a mais.
    await signOut(auth).catch(() => undefined);
    window.location.assign(token ? `${DESTINO}#google=${encodeURIComponent(token)}` : DESTINO);
  }

  return (
    <PalcoDeEntrada filme={<FilmeOriginkit />}>
      <span className="entrada-marca" aria-hidden="true">
        P
      </span>
      <h2 className="entrada-titulo">PORTINARI</h2>
      <p className="entrada-apagado">Design System da Caáju</p>

      {/* O Google em branco com contorno; a ação VERDE é o "Entrar" — como lá. */}
      <a href={DESTINO} onClick={entrarComGoogle} aria-disabled={ocupado} className="entrada-acao">
        <LogoDoGoogle />
        {ocupado ? "Abrindo…" : "Entrar com Google"}
      </a>

      <div className="entrada-separador" role="separator">
        <span>ou</span>
      </div>

      <div className="entrada-formulario">
        {/* Desenho de campo, não campo: ver o bloco no topo. */}
        <a href={DESTINO} className="entrada-campo">
          <span className="entrada-rotulo">E-mail</span>
          <span className="entrada-caixa" aria-hidden="true" />
        </a>
        <a href={DESTINO} className="entrada-campo">
          <span className="entrada-rotulo">Senha</span>
          <span className="entrada-caixa" aria-hidden="true" />
        </a>
        <a href={DESTINO} className="entrada-acao entrada-acao-destaque">
          Entrar
        </a>
      </div>

      <p className="entrada-apagado entrada-miudo">
        Recebeu um convite? Entre pelo botão do e-mail para criar sua senha.{" "}
        <a href="https://portinari.caaju.com.br/auth/esqueci-a-senha" className="underline underline-offset-4">
          Esqueci minha senha
        </a>
      </p>
    </PalcoDeEntrada>
  );
}
