/**
 * A abertura do site: cortina preta, a logo "Caáju" subindo letra por letra com um rastro
 * de lima que recolhe por trás de cada letra, um traço lima,
 * e a cortina sai para cima revelando a página. Referência: a abertura da afternow.co.
 *
 * 💡 A logo é SVG inline com um path por letra (caajuLogo.ts), não texto na Sora: assim é
 *    o desenho oficial da marca, e cada letra ainda anima sozinha.
 *
 * ⚠️ Componente de SERVIDOR e animação só em CSS (globals.css, bloco INTRO). Se dependesse
 *    de hidratação, a página apareceria primeiro e a cortina pularia por cima dela depois.
 *
 * ⚠️ Toca UMA vez por sessão. Quem decide é o script inline do layout, que roda antes da
 *    primeira pintura: na segunda página da visita ele marca `data-intro="visto"` no
 *    <html> e o CSS esconde a cortina antes dela aparecer. Abertura a cada clique cansa.
 *
 * 🔴 `aria-hidden`: é só desenho. Leitor de tela vai direto ao conteúdo, que está inteiro
 *    no HTML desde o começo. Com movimento reduzido a cortina nem aparece.
 */
import { caajuLogoLetras, caajuLogoViewBox } from "./caajuLogo";

export function Intro() {
  return (
    <div aria-hidden="true" className="intro">
      <div className="flex flex-col items-center">
        {/* Cada letra tem três cópias empilhadas: lima-claro atrás, lima no meio e branca na
            frente. As três sobem com o mesmo movimento, mas as coloridas saem depois, então
            arrastam um rastro de cor sob a letra até recolherem por trás dela. É a mesma
            ideia das faixas do rodapé (ArrivalBands), letra a letra. */}
        <svg viewBox={caajuLogoViewBox} className="intro-logo w-[min(70vw,36rem)]">
          {caajuLogoLetras.map((d, i) => {
            const atraso = 150 + i * 80;
            return (
              <g key={i}>
                <path d={d} className="intro-letra fill-primary-tenue" style={{ animationDelay: `${atraso + 240}ms` }} />
                <path d={d} className="intro-letra fill-primary" style={{ animationDelay: `${atraso + 120}ms` }} />
                <path d={d} className="intro-letra fill-on-inverted" style={{ animationDelay: `${atraso}ms` }} />
              </g>
            );
          })}
        </svg>
        <span className="intro-traco mt-6 h-1 w-24 rounded-button bg-primary" />
      </div>
    </div>
  );
}
