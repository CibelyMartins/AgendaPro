import { beforeAll, describe, expect, it, vi } from 'vitest';
import CategoryModel from '../models/categoryModel.js';
import ServiceModel from '../models/serviceModel.js';
import AppointmentModel from '../models/appointmentModel.js';

const query = vi.hoisted(() => ({ data: [] as unknown, error: null as unknown }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
      const builder: Record<string, (...args: any[]) => any> = {};
      for (const method of ['select', 'order', 'eq', 'neq', 'insert', 'update', 'delete']) builder[method] = () => builder;
      builder.maybeSingle = async () => ({ data: query.data, error: query.error });
      builder.single = async () => ({ data: query.data, error: query.error });
      builder.then = (resolve, reject) => Promise.resolve({ data: query.data, error: query.error }).then(resolve, reject);
      return builder;
    },
  }),
}));

let CategoryRepository: typeof import('../repositories/categoryRepository.js').default;
let ServiceRepository: typeof import('../repositories/serviceRepository.js').default;
let AppointmentRepository: typeof import('../repositories/appointmentRepository.js').default;
beforeAll(async () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'test-only-secret';
  [CategoryRepository, ServiceRepository, AppointmentRepository] = await Promise.all([
    import('../repositories/categoryRepository.js').then((module) => module.default),
    import('../repositories/serviceRepository.js').then((module) => module.default),
    import('../repositories/appointmentRepository.js').then((module) => module.default),
  ]);
});

describe('Repositories Supabase', () => {
  it('consulta, cria, atualiza e remove categorias e converte falhas', async () => {
    const repo = new CategoryRepository();
    const row = { id: '11111111-1111-4111-8111-111111111111', name: 'Cabelo', description: null, active: true };
    query.data = [row]; query.error = null;
    expect((await repo.findAll())[0]).toBeInstanceOf(CategoryModel);
    query.data = row;
    expect(await repo.findById(row.id)).not.toBeNull();
    expect((await repo.findById(row.id))?.toJSON()).toMatchObject(row);
    expect(await repo.create({ name: row.name })).toBeInstanceOf(CategoryModel);
    expect(await repo.update(row.id, { name: row.name })).toBeInstanceOf(CategoryModel);
    query.data = { id: row.id };
    expect(await repo.remove(row.id)).toEqual({ id: row.id });
    query.error = new Error('erro de banco');
    await expect(repo.findAll()).rejects.toThrow('erro de banco');
  });

  it('consulta, cria, atualiza e remove serviços e converte valores numéricos', async () => {
    const repo = new ServiceRepository();
    const row = { id: '22222222-2222-4222-8222-222222222222', category_id: '11111111-1111-4111-8111-111111111111', name: 'Corte', description: null, price: '50.00', duration_minutes: 30, active: true };
    query.data = [row]; query.error = null;
    expect((await repo.findAll())[0]).toBeInstanceOf(ServiceModel);
    query.data = row;
    expect((await repo.findById(row.id))?.price).toBe(50);
    expect(await repo.create({ category_id: row.category_id, name: row.name, price: 50, duration_minutes: 30 })).toBeInstanceOf(ServiceModel);
    expect(await repo.update(row.id, { category_id: row.category_id, name: row.name, price: 50, duration_minutes: 30 })).toBeInstanceOf(ServiceModel);
    query.data = { id: row.id };
    expect(await repo.remove(row.id)).toEqual({ id: row.id });
  });

  it('consulta agendamentos, filtra conflitos e executa o CRUD', async () => {
    const repo = new AppointmentRepository();
    const row = { id: '33333333-3333-4333-8333-333333333333', service_id: '22222222-2222-4222-8222-222222222222', client_name: 'Ana', client_phone: '11999999999', scheduled_at: '2026-12-01T10:00:00Z', status: 'agendado' as const, notes: null };
    query.data = [row]; query.error = null;
    expect((await repo.findAll())[0]).toBeInstanceOf(AppointmentModel);
    query.data = row;
    expect(await repo.findById(row.id)).toBeInstanceOf(AppointmentModel);
    await repo.findActiveByServiceId(row.service_id);
    await repo.findActiveByServiceId(row.service_id, row.id);
    const input = { service_id: row.service_id, client_name: row.client_name, client_phone: row.client_phone, scheduled_at: row.scheduled_at };
    expect(await repo.create(input)).toBeInstanceOf(AppointmentModel);
    expect(await repo.update(row.id, input)).toBeInstanceOf(AppointmentModel);
    query.data = { id: row.id };
    expect(await repo.remove(row.id)).toEqual({ id: row.id });
    query.error = new Error('erro de banco');
    await expect(repo.findActiveByServiceId(row.service_id)).rejects.toThrow('erro de banco');
  });
});
