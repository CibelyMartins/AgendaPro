import { describe, expect, it } from 'vitest';
import ValidationError from '../errors/ValidationError.js';
import CategoryModel from './categoryModel.js';
import ServiceModel from './serviceModel.js';
import AppointmentModel from './appointmentModel.js';

const categoryId = '11111111-1111-4111-8111-111111111111';
const serviceId = '22222222-2222-4222-8222-222222222222';

describe('CategoryModel: encapsulamento e domínio', () => {
  it('renomeia, altera descrição e ativa/desativa a categoria', () => {
    const category = new CategoryModel(categoryId, '  Cabelo  ', '  Cortes  ', true);
    expect(category.getId()).toBe(categoryId);
    expect(category.getName()).toBe('Cabelo');
    expect(category.getDescription()).toBe('Cortes');
    category.rename('Barbearia');
    category.changeDescription(null);
    category.deactivate();
    expect(category.isActive()).toBe(false);
    category.activate();
    expect(category.toJSON()).toEqual({ id: categoryId, name: 'Barbearia', description: null, active: true });
  });

  it('rejeita nome, descrição e estado inválidos', () => {
    expect(() => new CategoryModel(categoryId, ' ', null, true)).toThrow(ValidationError);
    expect(() => new CategoryModel(categoryId, 'x'.repeat(101), null, true)).toThrow(ValidationError);
    expect(() => new CategoryModel(categoryId, 'Cabelo', {} as string, true)).toThrow(ValidationError);
    expect(() => new CategoryModel(categoryId, 'Cabelo', null, 'sim' as unknown as boolean)).toThrow(ValidationError);
  });
});

describe('ServiceModel: encapsulamento e domínio', () => {
  it('altera os dados do serviço e mantém seu estado serializável', () => {
    const service = new ServiceModel(serviceId, categoryId, 'Corte', null, 50, 30, true);
    service.changeCategory('33333333-3333-4333-8333-333333333333');
    service.rename('  Corte premium  ');
    service.changeDescription('  Acabamento  ');
    service.changePrice(75);
    service.changeDuration(45);
    service.deactivate();
    expect(service.isActive()).toBe(false);
    service.activate();
    expect(service.getId()).toBe(serviceId);
    expect(service.getCategoryId()).toBe('33333333-3333-4333-8333-333333333333');
    expect(service.getName()).toBe('Corte premium');
    expect(service.getDescription()).toBe('Acabamento');
    expect(service.getPrice()).toBe(75);
    expect(service.getDurationMinutes()).toBe(45);
    expect(service.isActive()).toBe(true);
    expect(service.toJSON()).toEqual({
      id: serviceId, category_id: '33333333-3333-4333-8333-333333333333',
      name: 'Corte premium', description: 'Acabamento', price: 75,
      duration_minutes: 45, active: true,
    });
  });

  it('rejeita categoria, nome, descrição, preço, duração e estado inválidos', () => {
    expect(() => new ServiceModel(serviceId, 'id-invalido', 'Corte', null, 50, 30, true)).toThrow(ValidationError);
    expect(() => new ServiceModel(serviceId, categoryId, ' ', null, 50, 30, true)).toThrow(ValidationError);
    expect(() => new ServiceModel(serviceId, categoryId, 'Corte', {} as string, 50, 30, true)).toThrow(ValidationError);
    expect(() => new ServiceModel(serviceId, categoryId, 'Corte', null, 0, 30, true)).toThrow(ValidationError);
    expect(() => new ServiceModel(serviceId, categoryId, 'Corte', null, 50, 1.5, true)).toThrow(ValidationError);
    expect(() => new ServiceModel(serviceId, categoryId, 'Corte', null, 50, 30, 1 as unknown as boolean)).toThrow(ValidationError);
  });
});

describe('AppointmentModel: encapsulamento e domínio', () => {
  const makeAppointment = () => new AppointmentModel(
    '33333333-3333-4333-8333-333333333333', serviceId, 'Ana', '41999999999',
    '2026-12-01T10:00:00Z', 'agendado', null,
  );

  it('permite remarcar, atualizar cliente e alterar o estado', () => {
    const appointment = makeAppointment();
    appointment.changeClient('  Bia  ', '  41888888888  ');
    appointment.reschedule('2026-12-02T11:00:00Z');
    appointment.changeNotes('  Preferência manhã  ');
    appointment.complete();
    expect(appointment.getStatus()).toBe('concluido');
    appointment.cancel();
    expect(appointment.getId()).toBe('33333333-3333-4333-8333-333333333333');
    expect(appointment.getServiceId()).toBe(serviceId);
    expect(appointment.getClientName()).toBe('Bia');
    expect(appointment.getClientPhone()).toBe('41888888888');
    expect(appointment.getScheduledAt()).toBe('2026-12-02T11:00:00Z');
    expect(appointment.getNotes()).toBe('Preferência manhã');
    appointment.changeService('44444444-4444-4444-8444-444444444444');
    expect(appointment.toJSON()).toEqual({
      id: '33333333-3333-4333-8333-333333333333', service_id: '44444444-4444-4444-8444-444444444444',
      client_name: 'Bia', client_phone: '41888888888',
      scheduled_at: '2026-12-02T11:00:00Z', status: 'cancelado', notes: 'Preferência manhã',
    });
  });

  it('rejeita serviço, dados do cliente, data, status e observações inválidos', () => {
    expect(() => new AppointmentModel('id', 'servico-invalido', 'Ana', '41999999999', '2026-12-01T10:00:00Z', 'agendado', null)).toThrow(ValidationError);
    expect(() => new AppointmentModel('id', serviceId, ' ', '41999999999', '2026-12-01T10:00:00Z', 'agendado', null)).toThrow(ValidationError);
    expect(() => new AppointmentModel('id', serviceId, 'Ana', ' ', '2026-12-01T10:00:00Z', 'agendado', null)).toThrow(ValidationError);
    expect(() => new AppointmentModel('id', serviceId, 'Ana', '41999999999', 'data inválida', 'agendado', null)).toThrow(ValidationError);
    expect(() => new AppointmentModel('id', serviceId, 'Ana', '41999999999', '2026-12-01T10:00:00Z', 'invalido' as 'agendado', null)).toThrow(ValidationError);
    expect(() => new AppointmentModel('id', serviceId, 'Ana', '41999999999', '2026-12-01T10:00:00Z', 'agendado', {} as string)).toThrow(ValidationError);
  });
});
