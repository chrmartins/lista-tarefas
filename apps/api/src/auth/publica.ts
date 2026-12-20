import { SetMetadata } from '@nestjs/common';

export const ROTA_PUBLICA = 'rotaPublica';

/** Livra a rota do guard de sessão global. Sem isso, toda rota exige sessão. */
export const Publica = () => SetMetadata(ROTA_PUBLICA, true);
