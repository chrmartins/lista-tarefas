import { SetMetadata } from '@nestjs/common';

export const LIVRE_NO_MODO_LEITURA = 'livreNoModoLeitura';

/** Deixa a rota (ou o controller) escrever mesmo em modo leitura. Sem isso, toda escrita é barrada. */
export const LivreNoModoLeitura = () => SetMetadata(LIVRE_NO_MODO_LEITURA, true);
