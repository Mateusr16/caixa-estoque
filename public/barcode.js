/* Desenho de códigos de barras em SVG, sem biblioteca externa: EAN-13, EAN-8 e Code 128. */
(function (raiz) {
  // EAN: padrões "L"; "R" é o inverso de cores de L, e "G" é o R de trás para frente.
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const R = L.map((p) => p.replace(/./g, (b) => (b === '1' ? '0' : '1')));
  const G = R.map((p) => [...p].reverse().join(''));
  const PARIDADE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

  // Code 128: larguras (barra, espaço, barra...) dos valores 0 a 106.
  const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 ' +
    '123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 ' +
    '111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
    '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 ' +
    '141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 ' +
    '124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 ' +
    '311141 411131 211412 211214 211232 2331112').split(' ');

  // Dígito verificador dos códigos EAN (recebe o código sem o último dígito).
  function digitoEAN(base) {
    const soma = [...base].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 ? 1 : 3), 0);
    return String((10 - (soma % 10)) % 10);
  }
  const eanValido = (c) => /^(\d{8}|\d{13})$/.test(c) && digitoEAN(c.slice(0, -1)) === c.slice(-1);

  function ean13(c) {
    const par = PARIDADE[Number(c[0])];
    let b = '101';
    for (let i = 1; i <= 6; i++) b += (par[i - 1] === 'L' ? L : G)[Number(c[i])];
    b += '01010';
    for (let i = 7; i <= 12; i++) b += R[Number(c[i])];
    return b + '101';
  }
  function ean8(c) {
    return '101' + [...c.slice(0, 4)].map((d) => L[Number(d)]).join('') + '01010' + [...c.slice(4)].map((d) => R[Number(d)]).join('') + '101';
  }
  function code128(c) {
    if (!/^[\x20-\x7e]+$/.test(c)) return null; // acentos não podem ser representados
    let v;
    if (/^(\d\d)+$/.test(c)) v = [105, ...c.match(/\d\d/g).map(Number)]; // tipo C: 2 dígitos por símbolo
    else v = [104, ...[...c].map((x) => x.charCodeAt(0) - 32)]; // tipo B
    const verificador = v.reduce((s, x, i) => s + x * (i || 1), 0) % 103;
    return [...v, verificador, 106].map((x) => [...C128[x]].map((n, i) => (i % 2 ? '0' : '1').repeat(Number(n))).join('')).join('');
  }

  // Devolve { tipo, bits } já com a margem branca que o leitor precisa, ou null se o código não puder ser desenhado.
  function modulos(codigo) {
    const c = String(codigo ?? '').trim();
    if (!c) return null;
    let tipo = 'CODE128', bits, esq = 10, dir = 10;
    if (eanValido(c) && c.length === 13) { tipo = 'EAN13'; bits = ean13(c); esq = 11; dir = 7; }
    else if (eanValido(c)) { tipo = 'EAN8'; bits = ean8(c); esq = 7; dir = 7; }
    else bits = code128(c);
    return bits ? { tipo, bits: '0'.repeat(esq) + bits + '0'.repeat(dir) } : null;
  }

  // SVG esticável: a largura e a altura finais são definidas pelo CSS.
  function svg(codigo, moduloMm = 0.33) {
    const m = modulos(codigo);
    if (!m) return '';
    let d = '';
    m.bits.replace(/1+/g, (barra, i) => { d += `M${i} 0h${barra.length}v10h-${barra.length}z`; return barra; });
    return `<svg class="barras" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.bits.length} 10" preserveAspectRatio="none" shape-rendering="crispEdges" style="width:${(m.bits.length * moduloMm).toFixed(2)}mm"><rect width="${m.bits.length}" height="10" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  const api = { modulos, svg, digitoEAN, eanValido };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Barras = api;
})(this);
