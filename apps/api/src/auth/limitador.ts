import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { TOO_MANY_ATTEMPTS_MESSAGE } from '@lista-tarefas/contracts';

export const MAX_ATTEMPTS = 10;
const SWEEP_INTERVAL_MS = 60_000;

interface Window {
  count: number;
  endsAt: number;
}

/**
 * Contador de tentativas em memória (há uma instância só da api; reiniciar zera).
 * A janela começa na primeira tentativa e não é estendida pelas recusadas.
 */
@Injectable()
export class Limitador {
  private readonly windows = new Map<string, Window>();
  private sweptAt = 0;

  /**
   * Conta a tentativa em todas as chaves; se alguma já chegou ao limite, lança 429 sem
   * contar em nenhuma. Conta antes de saber o resultado para pedidos em paralelo não
   * passarem do limite: quem não devia contar chama `desfazer`.
   */
  tentar(keys: readonly string[], windowMs: number): void {
    const now = Date.now();
    this.sweep(now);
    const current = keys.map((key) => {
      const window = this.windows.get(key);
      return window && window.endsAt > now ? window : { count: 0, endsAt: now + windowMs };
    });
    if (current.some((window) => window.count >= MAX_ATTEMPTS)) {
      throw new HttpException(
        HttpException.createBody(TOO_MANY_ATTEMPTS_MESSAGE, 'Too Many Requests', HttpStatus.TOO_MANY_REQUESTS),
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    keys.forEach((key, index) => {
      const window = current[index]!;
      window.count += 1;
      this.windows.set(key, window);
    });
  }

  /** Devolve uma tentativa contada por `tentar`. */
  desfazer(key: string): void {
    const window = this.windows.get(key);
    if (!window) return;
    window.count -= 1;
    // Sem tentativas contadas, a janela ainda não começou.
    if (window.count <= 0) this.windows.delete(key);
  }

  zerar(key: string): void {
    this.windows.delete(key);
  }

  private sweep(now: number): void {
    if (now - this.sweptAt < SWEEP_INTERVAL_MS) return;
    this.sweptAt = now;
    for (const [key, window] of this.windows) {
      if (window.endsAt <= now) this.windows.delete(key);
    }
  }
}
