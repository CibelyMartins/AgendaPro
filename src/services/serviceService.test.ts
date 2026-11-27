import { describe, expect, it, vi } from 'vitest';
import CategoryRepository from '../repositories/categoryRepository.js';
import ServiceRepository from '../repositories/serviceRepository.js';
import DomainError from './domainError.js';
import ServiceService from './serviceService.js';

vi.mock('../config/supabase.js', () => ({ default: {} }));

const validService = { category_id: '11111111-1111-4111-8111-111111111111', name: 'Corte', price: 50, duration_minutes: 30 };

function setup(category: { id: string; active: boolean } | null = { id: validService.category_id, active: true }) {
  const services = {
    findAll: vi.fn(async () => []), findById: vi.fn(async () => null),
    create: vi.fn(async (data) => data), update: vi.fn(async (_id, data) => data), remove: vi.fn(async (id) => ({ id })),
  } as unknown as ServiceRepository;
  const categories = {
    findById: vi.fn(async () => category),
  } as unknown as CategoryRepository;
  return { service: new ServiceService(services, categories), services, categories };
}

describe('ServiceService regras de serviço', () => {
  it('cria serviço válido somente em categoria ativa', async () => {
    const { service, services, categories } = setup();
    await expect(service.create(validService)).resolves.toEqual(validService);
    expect(categories.findById).toHaveBeenCalledWith(validService.category_id);
    expect(services.create).toHaveBeenCalledWith(validService);
  });

  it('rejeita preço zero e duração fracionada', async () => {
    const { service, services } = setup();
    await expect(service.create({ ...validService, price: 0 })).rejects.toMatchObject({ statusCode: 400 });
    await expect(service.create({ ...validService, duration_minutes: 15.5 })).rejects.toMatchObject({ statusCode: 400 });
    expect(services.create).not.toHaveBeenCalled();
  });

  it('rejeita categoria inexistente ou inativa', async () => {
    await expect(setup(null).service.create(validService)).rejects.toMatchObject({ statusCode: 404 });
    await expect(setup({ id: validService.category_id, active: false }).service.create(validService))
      .rejects.toMatchObject({ statusCode: 400 });
  });

  it('exige serviço existente antes de atualizar', async () => {
    const { service, services } = setup();
    await expect(service.update('missing', validService)).rejects.toBeInstanceOf(DomainError);
    expect(services.update).not.toHaveBeenCalled();
  });

  it('converte violação de chave estrangeira na remoção em conflito', async () => {
    const { service, services } = setup();
    vi.mocked(services.remove).mockRejectedValue({ code: '23503' });
    await expect(service.remove('service-id')).rejects.toMatchObject({ statusCode: 409 });
  });
});
