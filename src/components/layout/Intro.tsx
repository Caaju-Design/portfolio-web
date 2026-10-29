/**
 * A abertura do site: cortina preta, "Caáju" subindo letra por letra, um traço lima, e a
 * cortina sai para cima revelando a página. Referência: a abertura da afternow.co.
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
const marca = ["C", "a", "á", "j", "u"];

export function Intro() {
  return (
    <div aria-hidden="true" className="intro">
      <div className="flex flex-col items-center">
        <p className="flex overflow-hidden pb-[0.2em] font-display text-[min(22vw,12rem)] font-semibold leading-none tracking-tighter text-on-inverted">
          {marca.map((letra, i) => (
            <span key={i} className="intro-letra" style={{ animationDelay: `${120 + i * 60}ms` }}>
              {letra}
            </span>
          ))}
        </p>
        <span className="intro-traco mt-2 h-1 w-24 rounded-button bg-primary" />
      </div>
    </div>
  );
}
