import { Controller, HttpCode, Post } from '@nestjs/common';
import type { UrlDeAssinatura } from '@lista-tarefas/contracts';
import { SessaoAtual } from '../auth/sessao.guard.js';
import type { SessaoAtiva } from '../auth/auth.service.js';
import { AssinaturaService } from './assinatura.service.js';
import { LivreNoModoLeitura } from './livre-no-modo-leitura.js';

/** Livre no modo leitura: é por aqui que a pessoa volta a poder editar. */
@Controller('assinatura')
@LivreNoModoLeitura()
export class AssinaturaController {
  constructor(private readonly assinatura: AssinaturaService) {}

  @Post('checkout')
  @HttpCode(200)
  checkout(@SessaoAtual() sessao: SessaoAtiva): Promise<UrlDeAssinatura> {
    return this.assinatura.checkout(sessao.conta.id);
  }

  @Post('portal')
  @HttpCode(200)
  portal(@SessaoAtual() sessao: SessaoAtiva): Promise<UrlDeAssinatura> {
    return this.assinatura.portal(sessao.conta.id);
  }
}
