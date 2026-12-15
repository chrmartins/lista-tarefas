import { describe, expect, it } from 'vitest';
import { alturaDoMural, applyPreset, clampPosition, clampSize, estiloDoRecado, firstFreeSpot, rotacao, xExibido } from './geometria';

describe('geometria do mural', () => {
  it('CA-5: a rotação fica entre −2° e 2° e é sempre a mesma para o mesmo id', () => {
    const valores = Array.from({ length: 500 }, (_, i) => rotacao(i + 1));
    expect(valores.every((graus) => graus >= -2 && graus <= 2)).toBe(true);
    expect(new Set(valores).size, 'recados diferentes não ficam todos iguais').toBeGreaterThan(10);
    expect(valores.some((graus) => graus < 0) && valores.some((graus) => graus > 0)).toBe(true);
    expect(rotacao(42)).toBe(rotacao(42));
    expect(rotacao(2_147_483_647)).toBeGreaterThanOrEqual(-2);
    expect(rotacao(2_147_483_647)).toBeLessThanOrEqual(2);
  });

  it('CA-5: o estilo leva posição e tamanho em rem, a rotação e a camada', () => {
    expect(estiloDoRecado({ id: 7, x: 90, y: 4.5, width: 14, height: 11, z: 9 }, 46)).toEqual({
      '--note-x': '46rem',
      '--note-y': '4.5rem',
      '--note-w': '14rem',
      '--note-h': '11rem',
      '--note-rot': `${rotacao(7)}deg`,
      zIndex: 9,
    });
  });

  it('CA-6: no mural estreito o x exibido encosta na borda direita; quando cabe, fica o salvo', () => {
    expect(xExibido(90, 14, 60)).toBe(46);
    expect(xExibido(10, 14, 60)).toBe(10);
    expect(xExibido(46, 14, 60)).toBe(46);
    // Mural mais estreito que o próprio recado: encosta na esquerda, nunca negativo.
    expect(xExibido(5, 14, 10)).toBe(0);
    // Largura ainda não medida: usa o salvo.
    expect(xExibido(90, 14, null)).toBe(90);
  });

  it('CA-6: o mural tem no mínimo 40rem e cresce até o recado mais baixo mais 6rem', () => {
    expect(alturaDoMural([])).toBe(40);
    expect(alturaDoMural([{ y: 10, height: 14 }])).toBe(40);
    expect(alturaDoMural([{ y: 10, height: 14 }, { y: 60, height: 14 }])).toBe(80);
    expect(alturaDoMural([{ y: 21, height: 13 }])).toBe(40);
    expect(alturaDoMural([{ y: 21, height: 14 }])).toBe(41);
  });

  describe('CA-1: primeiro espaço livre para o recado novo (14x14, 1rem de folga, a partir de 1,5; 1,5)', () => {
    const papel = (x: number, y: number, width = 14, height = 14) => ({ x, y, width, height });

    it('mural vazio: no canto, em 1,5; 1,5', () => {
      expect(firstFreeSpot([], 80)).toEqual({ x: 1.5, y: 1.5 });
    });

    it('acha o espaço entre dois recados na primeira linha', () => {
      // Livre de 16,5 a 34: cabe um papel de 14 com 1rem de folga dos dois lados a partir de x 16,5.
      expect(firstFreeSpot([papel(1.5, 1.5), papel(33.5, 1.5)], 80)).toEqual({ x: 16.5, y: 1.5 });
    });

    it('linha cheia: desce para a primeira linha livre', () => {
      const linha = [papel(1.5, 1.5), papel(17.5, 1.5), papel(33.5, 1.5)];
      expect(firstFreeSpot(linha, 50)).toEqual({ x: 1.5, y: 16.5 });
    });

    it('mural cheio: 1,5rem abaixo do recado mais baixo', () => {
      // Dois papéis de 20x20 lado a lado em 46rem, mais um embaixo: nenhum buraco de 16x16 dentro da altura do mural.
      const cheio = [papel(1.5, 1.5, 20, 20), papel(22.5, 1.5, 20, 20), papel(1.5, 22.5, 20, 20), papel(22.5, 22.5, 20, 20)];
      expect(firstFreeSpot(cheio, 46)).toEqual({ x: 1.5, y: 44 });
    });

    it('largura estreita: o papel não passa da borda direita (1,5rem de margem)', () => {
      // Em 31,5rem só cabe uma coluna: a segunda iria de 16,5 a 30,5, a menos de 1,5rem da borda.
      expect(firstFreeSpot([papel(1.5, 1.5)], 31.5)).toEqual({ x: 1.5, y: 16.5 });
      expect(firstFreeSpot([papel(1.5, 1.5)], 32)).toEqual({ x: 16.5, y: 1.5 });
      // Recado salvo além da borda conta onde ele é desenhado (encostado na direita, de 16 a 30).
      expect(firstFreeSpot([papel(90, 1.5)], 30)).toEqual({ x: 1.5, y: 16.5 });
    });
  });

  it('CA-3: o arrasto prende o recado nas bordas esquerda, de cima e direita, e é livre para baixo', () => {
    // Mural de 60rem, recado de 14 de largura: o x vai de 0 a 46.
    expect(clampPosition(-5, -3, 14, 60)).toEqual({ x: 0, y: 0 });
    expect(clampPosition(80, 10, 14, 60)).toEqual({ x: 46, y: 10 });
    expect(clampPosition(12.34, 250.06, 14, 60)).toEqual({ x: 12.3, y: 250.1 });
    // Para baixo só o limite da API.
    expect(clampPosition(5, 5000, 14, 60)).toEqual({ x: 5, y: 1000 });
    // Sem a largura medida, só os limites da API.
    expect(clampPosition(150, 4, 14, null)).toEqual({ x: 100, y: 4 });
  });

  it('CA-4: o tamanho fica entre 10x8 e 28x24, em passos de 0,5, sem passar da borda direita', () => {
    expect(clampSize(2, 5, 2, 60)).toEqual({ width: 10, height: 8 });
    expect(clampSize(2, 40, 40, 60)).toEqual({ width: 28, height: 24 });
    expect(clampSize(2, 15.3, 12.8, 60)).toEqual({ width: 15.5, height: 13 });
    // Recado em x = 40 num mural de 60: a largura para em 20.
    expect(clampSize(40, 27, 14, 60)).toEqual({ width: 20, height: 14 });
    // Sem espaço para o mínimo, fica no mínimo.
    expect(clampSize(55, 27, 14, 60)).toEqual({ width: 10, height: 14 });
  });

  it('CA-7: "Grande" num recado no canto direito recua o x; quando cabe, o x fica', () => {
    expect(applyPreset(46, { width: 20, height: 18 }, 60)).toEqual({ x: 40, width: 20, height: 18 });
    expect(applyPreset(10, { width: 20, height: 18 }, 60)).toEqual({ x: 10, width: 20, height: 18 });
    // Mural mais estreito que o tamanho: encosta no 0.
    expect(applyPreset(5, { width: 20, height: 18 }, 15)).toEqual({ x: 0, width: 20, height: 18 });
    expect(applyPreset(46, { width: 20, height: 18 }, null)).toEqual({ x: 46, width: 20, height: 18 });
  });
});
