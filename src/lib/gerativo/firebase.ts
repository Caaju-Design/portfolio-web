import "server-only";

import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * O banco da experiência gerativa, APARTADO do banco de operação (ADR-036).
 *
 * 🔴 Projeto Firebase/GCP próprio, com conta de serviço própria, que só tem papel
 *    `Cloud Datastore User` NESTE projeto. Decisão da Manu em 09/12: se alguém achar um
 *    furo na rota gerativa, a credencial que ela carrega não abre `cases`, `leads`,
 *    `accessLogs` nem nada do `portfolio-6a82b`.
 *
 * 🔴 Este módulo NUNCA importa `@/lib/firebase/admin`, e nada em `lib/gerativo/` nem em
 *    `app/api/gerativo/` importa. O `check-adr.mjs` barra no build (regra ADR-036).
 *
 * ⚠️ App NOMEADO ("gerativo"). O `firebase-admin` guarda apps num registro global por
 *    processo; com o app padrão, este módulo e o `lib/firebase/admin.ts` disputariam o
 *    mesmo nome, e quem subisse primeiro ganharia — com a credencial errada para o outro.
 *
 * Sem as três variáveis o recurso fica DESLIGADO (`configurado()` devolve false) e a rota
 * responde com o conteúdo estático. Não lança: site sem gerativo continua sendo site.
 */
const NOME = "gerativo";

export function configurado(): boolean {
  return Boolean(
    process.env.GERATIVO_FIREBASE_PROJECT_ID &&
      process.env.GERATIVO_FIREBASE_CLIENT_EMAIL &&
      process.env.GERATIVO_FIREBASE_PRIVATE_KEY,
  );
}

function app(): App {
  if (getApps().some((a) => a.name === NOME)) return getApp(NOME);

  const projectId = process.env.GERATIVO_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.GERATIVO_FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.GERATIVO_FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Banco gerativo não configurado (GERATIVO_FIREBASE_*).");
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }, NOME);
}

export const dbGerativo = (): Firestore => getFirestore(app());
