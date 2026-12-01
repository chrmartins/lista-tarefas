import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('retorna status ok', () => {
    expect(new HealthController().check()).toEqual({ status: 'ok' });
  });
});
