/**
 * A abertura do site, que é também o loading: cortina preta com uma barra lima enchendo,
 * o percentual pequeno à esquerda acima dela e a logo pequena à direita, entrando em loop
 * letra a letra com um rastro lima que recolhe por trás de cada letra. Quando a página
 * termina de carregar, as letras saem para cima do U para o C e a cortina sobe.
 * Referência: a abertura da afternow.co, com o rastro das faixas do rodapé (ArrivalBands).
 *
 * 💡 A logo é SVG inline com um path por letra (caajuLogo.ts), não texto: é o desenho
 *    oficial da marca, e cada letra ainda anima sozinha.
 *
 * ⚠️ Componente de SERVIDOR, e o progresso roda num script inline logo depois da marcação,
 *    antes da hidratação. Se dependesse do React, a página apareceria primeiro e a cortina
 *    pularia por cima dela depois.
 *
 * ⚠️ O script escreve só no <html> (`--intro-p` e `data-intro`), que tem
 *    `suppressHydrationWarning`. Mexer no texto daqui de dentro quebraria a hidratação:
 *    por isso o número é um `counter()` do CSS lendo `--intro-p`.
 *
 * ⚠️ Toca UMA vez por sessão. Quem decide é o script inline do layout: na segunda página
 *    da visita ele marca `data-intro="visto"` no <html> e o CSS esconde a cortina antes dela
 *    aparecer. Se o script daqui falhar, a cortina sai sozinha aos 8s (globals.css).
 *
 * 🔴 `aria-hidden`: é só desenho. Leitor de tela vai direto ao conteúdo, que está inteiro
 *    no HTML desde o começo. Com movimento reduzido a cortina nem aparece.
 */
import { caajuLogoLetras, caajuLogoViewBox } from "./caajuLogo";

/** Duração de uma volta do loop da logo; tem que bater com `.intro-letra` no globals.css. */
const VOLTA = 1800;
/** Janela da volta em que as cinco letras e os rastros estão parados no lugar. */
const PARADA = [1010, 1400];

const progresso = `(function(){
var h=document.documentElement;if(h.dataset.intro==="visto")return;
var t0=performance.now(),MIN=1600,visto=0,carregou=document.readyState==="complete";
addEventListener("load",function(){carregou=true});
function alvo(){if(carregou)return 1;var im=document.images,ok=0;for(var i=0;i<im.length;i++)if(im[i].complete)ok++;return Math.min(.95,(ok+1)/(im.length+2));}
function fase(){var l=document.querySelector(".intro-letra"),a=l&&l.getAnimations&&l.getAnimations()[0];return a&&a.currentTime!=null?a.currentTime%${VOLTA}:(performance.now()-t0)%${VOLTA};}
function passo(agora){var a=Math.min(alvo(),(agora-t0)/MIN);visto+=(a*100-visto)*.12;if(a>=1&&visto>99.5)visto=100;
h.style.setProperty("--intro-p",String(Math.floor(visto)));
if(visto===100){var f=fase();if(f>=${PARADA[0]}&&f<=${PARADA[1]}){h.dataset.intro="saindo";return}}
requestAnimationFrame(passo)}
requestAnimationFrame(passo)})()`;

export function Intro() {
  const ultima = caajuLogoLetras.length - 1;
  return (
    <div aria-hidden="true" className="intro">
      <div className="w-[min(80vw,28rem)]">
        <div className="flex items-end justify-between">
          <span className="intro-pct font-mono text-xs tabular-nums text-on-inverted-muted" />
          {/* Cada letra tem três cópias empilhadas: lima-claro atrás, lima no meio e branca na
              frente. As coloridas saem um pouco depois, então arrastam um rastro sob a letra
              até recolherem por trás dela. Na entrada a ordem é C→u; na saída, u→C. */}
          <svg viewBox={caajuLogoViewBox} className="intro-logo h-6 w-auto">
            {caajuLogoLetras.map((d, i) => {
              const entra = i * 80;
              const sai = (ultima - i) * 70;
              return (
                <g key={i}>
                  {[
                    ["fill-primary-tenue", 90],
                    ["fill-primary", 45], // lima-ok: rastro sobre a cortina preta, é desenho e não letra
                    ["fill-on-inverted", 0],
                  ].map(([cor, rastro]) => (
                    <path
                      key={cor}
                      d={d}
                      className={`intro-letra ${cor}`}
                      style={
                        {
                          "--entra": `${entra + Number(rastro)}ms`,
                          "--sai": `${sai + Number(rastro)}ms`,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="intro-trilho mt-3 h-1 overflow-hidden rounded-button bg-on-inverted/15">
          <div className="intro-barra h-full rounded-button bg-primary" />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: progresso }} />
    </div>
  );
}
