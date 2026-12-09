import "server-only";

import { z } from "zod";

import type { Resposta } from "./catalogo";

/**
 * A chamada ao modelo (ADR-036). `fetch` direto na API do OpenRouter, que fala o formato
 * da OpenAI, com o Zod validando a volta. Sem SDK de IA: são ~80 linhas, e a única
 * dependência nova do projeto é o `zod`.
 *
 * 🔴 A chave (`OPENROUTER_API_KEY`) só existe no servidor. Este arquivo importa
 *    `server-only`: se um componente de cliente puxar, o build quebra.
 *
 * 🔴 Nada de dado de contato aqui. O prompt recebe só o que o recurso montou, a partir
 *    de opções fechadas e de texto que já passou por `limparTexto`.
 *
 * Modelo: `GERATIVO_MODELOS`, lista separada por vírgula, na ordem de preferência. O
 * padrão é `openrouter/free`, o roteador do OpenRouter que escolhe um modelo gratuito que
 * suporte saída estruturada. Com mais de um, o OpenRouter tenta o seguinte quando o
 * primeiro cai (campo `models`).
 */

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const TEMPO_MAXIMO_MS = 25_000;

export type Pedido = {
  sistema: string;
  usuario: string;
  esquema: z.ZodType;
  nome: string;
};

export type Gerado = { resposta: Resposta; modelo: string };

function modelos(): string[] {
  const lista = (process.env.GERATIVO_MODELOS ?? "openrouter/free")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return lista.length > 0 ? lista : ["openrouter/free"];
}

/** Alguns modelos gratuitos embrulham o JSON em ```json ... ``` mesmo pedindo saída estruturada. */
export function extrairJson(conteudo: string): unknown {
  const semCerca = conteudo.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  const inicio = semCerca.indexOf("{");
  const fim = semCerca.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) throw new Error("sem JSON");
  return JSON.parse(semCerca.slice(inicio, fim + 1));
}

/**
 * O esquema vai como GUIA, não como trava (`strict: false`): cada provedor gratuito aceita
 * um pedaço diferente do JSON Schema, e o modo estrito recusa `oneOf`, `minLength` e
 * afins em vários deles. A trava de verdade é o `parse` do Zod na volta. O `oneOf` vira
 * `anyOf`, que é o que quase todo provedor entende.
 */
function esquemaJson(esquema: z.ZodType): unknown {
  const { $schema: _, ...resto } = z.toJSONSchema(esquema) as Record<string, unknown>;
  return JSON.parse(JSON.stringify(resto).replaceAll('"oneOf":', '"anyOf":'));
}

async function uma(pedido: Pedido, lista: string[]): Promise<Gerado> {
  const resposta = await fetch(ENDPOINT, {
    method: "POST",
    signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      // Identificação genérica do app no painel do OpenRouter; nada do visitante.
      "X-Title": "Caaju site",
    },
    body: JSON.stringify({
      model: lista[0],
      ...(lista.length > 1 ? { models: lista } : {}),
      temperature: 0.4,
      max_tokens: 1800,
      messages: [
        { role: "system", content: pedido.sistema },
        { role: "user", content: pedido.usuario },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: pedido.nome, strict: false, schema: esquemaJson(pedido.esquema) },
      },
    }),
  });
  if (!resposta.ok) throw new Error(`openrouter ${resposta.status}`);

  const corpo = (await resposta.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const conteudo = corpo.choices?.[0]?.message?.content ?? "";
  const validado = pedido.esquema.parse(extrairJson(conteudo)) as Resposta;
  return { resposta: validado, modelo: corpo.model ?? lista[0] };
}

/**
 * Tenta no máximo duas vezes: modelo gratuito erra o formato de vez em quando, e a segunda tentativa
 * quase sempre acerta. Não tenta mais que isso: cada tentativa gasta uma das 50 do dia.
 */
export async function gerar(pedido: Pedido, podeRepetir: () => Promise<boolean>): Promise<Gerado> {
  const lista = modelos();
  try {
    return await uma(pedido, lista);
  } catch (primeira) {
    // Timeout não repete: o visitante já esperou 25s. E a segunda tentativa só sai se
    // ainda couber no teto do dia — ela é chamada paga como qualquer outra.
    if ((primeira as Error).name === "TimeoutError" || !(await podeRepetir())) throw primeira;
    return uma(pedido, lista);
  }
}
