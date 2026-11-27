import { describe, expect, it } from 'vitest';
import AppointmentRules from './appointmentRules.js';

describe('AppointmentRules', () => {
  it('identifica sobreposição parcial de horários', () => {
    expect(AppointmentRules.overlaps('2026-12-01T10:30:00Z', 60, [
      { scheduled_at: '2026-12-01T10:00:00Z', status: 'agendado' },
    ])).toBe(true);
  });

  it('permite horários consecutivos e ignora agendamentos cancelados', () => {
    expect(AppointmentRules.overlaps('2026-12-01T11:00:00Z', 60, [
      { scheduled_at: '2026-12-01T10:00:00Z', status: 'agendado' },
      { scheduled_at: '2026-12-01T10:30:00Z', status: 'cancelado' },
    ])).toBe(false);
  });

});
