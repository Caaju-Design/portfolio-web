/**
 * As faixas de lima entre a página e o rodapé. Referência: as faixas coloridas que a
 * afternow.co mostra quando a rolagem chega no fim, aqui com o branding da Caáju.
 *
 * ⚠️ São folhas empilhadas, igual ao <main>: cada uma rola junto com a página, tem quinas
 *    de baixo e se enfia atrás das quinas da anterior (`-mt` + `pt` do tamanho do raio).
 *    Na ordem de z: página (10) > lima (9) > lima clarinho (8) > rodapé parado (0). Por
 *    isso, quando a página sobe, aparecem o lima, depois o clarinho, e só então o preto.
 *
 * 🔴 Ficam fora do `<footer>` de propósito. O rodapé é sticky e se revela de baixo para
 *    cima; faixa dentro dele apareceria POR ÚLTIMO, não na chegada.
 */
const faixa =
  "relative -mt-(--radius-card) box-content h-10 rounded-b-(--radius-card) pt-(--radius-card) md:h-14";

export function ArrivalBands() {
  return (
    <div aria-hidden="true">
      <div className={`${faixa} z-[9] bg-primary`} />
      <div className={`${faixa} z-[8] bg-primary-tenue`} />
    </div>
  );
}
