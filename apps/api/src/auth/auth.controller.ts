import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Conta } from '@lista-tarefas/contracts';
import { LivreNoModoLeitura } from '../assinatura/livre-no-modo-leitura.js';
import { AuthService, type Entrada, type SessaoAtiva } from './auth.service.js';
import { apagarCookie, definirCookie } from './cookie.js';
import { ipDoCliente } from './ip-do-cliente.js';
import { Publica } from './publica.js';
import { SessaoAtual } from './sessao.guard.js';
import { SoJsonGuard } from './so-json.guard.js';

function entrando(response: Response, { conta, token }: Entrada): Conta {
  definirCookie(response, token);
  return conta;
}

@Controller('auth')
@LivreNoModoLeitura()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('cadastro')
  @Publica()
  @UseGuards(SoJsonGuard)
  async cadastrar(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<Conta> {
    return entrando(response, await this.auth.cadastrar(body, ipDoCliente(request)));
  }

  @Post('entrar')
  @Publica()
  @HttpCode(200)
  @UseGuards(SoJsonGuard)
  async entrar(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<Conta> {
    return entrando(response, await this.auth.entrar(body, ipDoCliente(request)));
  }

  @Post('esqueci-senha')
  @Publica()
  @HttpCode(204)
  @UseGuards(SoJsonGuard)
  async esqueciSenha(@Body() body: unknown, @Req() request: Request): Promise<void> {
    await this.auth.pedirRedefinicao(body, ipDoCliente(request));
  }

  @Post('redefinir-senha')
  @Publica()
  @HttpCode(204)
  @UseGuards(SoJsonGuard)
  async redefinirSenha(@Body() body: unknown): Promise<void> {
    await this.auth.redefinirSenha(body);
  }

  @Post('sair')
  @HttpCode(204)
  async sair(@SessaoAtual() sessao: SessaoAtiva, @Res({ passthrough: true }) response: Response): Promise<void> {
    await this.auth.sair(sessao.id);
    apagarCookie(response);
  }

  @Get('eu')
  eu(@SessaoAtual() sessao: SessaoAtiva): Conta {
    return sessao.conta;
  }
}
