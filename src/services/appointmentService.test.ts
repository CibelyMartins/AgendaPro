import { describe, expect, it, vi } from 'vitest';
import AppointmentRepository from '../repositories/appointmentRepository.js';
import ServiceRepository from '../repositories/serviceRepository.js';
import AppointmentService from './appointmentService.js';

vi.mock('../config/supabase.js', () => ({ default: {} }));

const serviceId = '22222222-2222-4222-8222-222222222222';
const appointmentId = '33333333-3333-4333-8333-333333333333';
const payload = { service_id: serviceId, client_name: 'Ana', client_phone: '11999999999', scheduled_at: '2026-12-01T10:00:00Z' };

function setup(overrides: { service?: object | null; appointments?: Array<{ id: string; scheduled_at: string; status: 'agendado' | 'concluido' | 'cancelado' }> } = {}) {
  const appointments = {
    findAll: vi.fn(async () => []), findById: vi.fn(async () => ({ id: appointmentId })),
    findActiveByServiceId: vi.fn(async () => overrides.appointments ?? []),
    create: vi.fn(async (data) => data), update: vi.fn(async (_id, data) => data), remove: vi.fn(async (id) => ({ id })),
  } as unknown as AppointmentRepository;
  const services = {
    findById: vi.fn(async () => Object.prototype.hasOwnProperty.call(overrides, 'service')
      ? overrides.service
      : { id: serviceId, active: true, duration_minutes: 60 }),
  } as unknown as ServiceRepository;
  return { service: new AppointmentService(appointments, services), appointments, services };
}

describe('AppointmentService regras da agenda', () => {
  it('cria agendamento quando o horário está livre', async () => {
    const { service, appointments } = setup();
    await expect(service.create(payload)).resolves.toEqual(payload);
    expect(appointments.create).toHaveBeenCalledWith(payload);
  });

  it('rejeita horário parcialmente sobreposto e ignora cancelados', async () => {
    const overlapping = { id: '44444444-4444-4444-8444-444444444444', scheduled_at: '2026-12-01T10:30:00Z', status: 'agendado' as const };
    const { service, appointments } = setup({ appointments: [overlapping] });
    await expect(service.create(payload)).rejects.toMatchObject({ statusCode: 409 });
    expect(appointments.create).not.toHaveBeenCalled();

    const cancelled = setup({ appointments: [{ ...overlapping, status: 'cancelado' }] });
    await expect(cancelled.service.create(payload)).resolves.toEqual(payload);
  });

  it('rejeita serviço inexistente, inativo e data inválida', async () => {
    await expect(setup({ service: null }).service.create(payload)).rejects.toMatchObject({ statusCode: 404 });
    await expect(setup({ service: { id: serviceId, active: false, duration_minutes: 60 } }).service.create(payload))
      .rejects.toMatchObject({ statusCode: 400 });
    await expect(setup().service.create({ ...payload, scheduled_at: 'data inválida' }))
      .rejects.toMatchObject({ statusCode: 400 });
  });

  it('atualiza o horário excluindo o próprio agendamento da verificação', async () => {
    const { service, appointments } = setup();
    await expect(service.update(appointmentId, payload)).resolves.toEqual(payload);
    expect(appointments.findActiveByServiceId).toHaveBeenCalledWith(serviceId, appointmentId);
  });

  it('converte duplicidade do banco em conflito HTTP', async () => {
    const { service, appointments } = setup();
    vi.mocked(appointments.create).mockRejectedValue({ code: '23505' });
    await expect(service.create(payload)).rejects.toMatchObject({ statusCode: 409 });
  });
});
