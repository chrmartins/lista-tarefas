import { afterEach, describe, expect, it } from 'vitest';
import { dropPosition, laneAt } from './drop-position';

// Três cartões de 50 px, a cada 60 px: pontos médios em 65, 125 e 185.
const rects = [0, 1, 2].map((i) => ({ top: 40 + i * 60, height: 50 }));

describe('dropPosition', () => {
  it('CA-2: o início, o meio e o fim da raia dão o índice certo', () => {
    expect(dropPosition(45, rects)).toBe(0);
    expect(dropPosition(64, rects)).toBe(0);
    expect(dropPosition(65, rects)).toBe(1);
    expect(dropPosition(95, rects)).toBe(1);
    expect(dropPosition(150, rects)).toBe(2);
    expect(dropPosition(185, rects)).toBe(3);
    expect(dropPosition(400, rects)).toBe(3);
  });

  it('CA-2: o ponteiro acima de tudo dá 0, e a raia vazia sempre 0', () => {
    expect(dropPosition(-50, rects)).toBe(0);
    expect(dropPosition(10, [])).toBe(0);
    expect(dropPosition(900, [])).toBe(0);
  });
});

describe('laneAt', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('CA-2: acha a raia pelo ponto e ignora fora dela e a raia otimista (id negativo)', () => {
    document.body.innerHTML = '<section data-lane-id="1"></section><section data-lane-id="-1"></section>';
    const [real, otimista] = [...document.querySelectorAll<HTMLElement>('section')];
    real!.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }) as DOMRect;
    otimista!.getBoundingClientRect = () => ({ left: 100, top: 0, width: 100, height: 100, right: 200, bottom: 100 }) as DOMRect;
    expect(laneAt(50, 50)).toBe(real);
    expect(laneAt(150, 50)).toBeNull();
    expect(laneAt(500, 500)).toBeNull();
  });

  it('CA-2: abaixo do último cartão de uma raia baixa, dentro da altura do quadro, ainda é a raia; abaixo do quadro não', () => {
    document.body.innerHTML = '<div class="kanban-board"><section data-lane-id="1"></section></div>';
    const rect = (top: number, height: number) => ({ left: 0, top, width: 100, height, right: 100, bottom: top + height }) as DOMRect;
    document.querySelector('.kanban-board')!.getBoundingClientRect = () => rect(0, 400);
    const lane = document.querySelector<HTMLElement>('section')!;
    lane.getBoundingClientRect = () => rect(0, 100);
    expect(laneAt(50, 90)).toBe(lane);
    expect(laneAt(50, 300)).toBe(lane);
    expect(laneAt(50, 450)).toBeNull();
  });
});
