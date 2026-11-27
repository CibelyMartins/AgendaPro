import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const db = vi.hoisted(() => ({
  category: { id: '11111111-1111-4111-8111-111111111111', name: 'Cabelo', description: 'Cuidados', active: true },
  service: { id: '22222222-2222-4222-8222-222222222222', category_id: '11111111-1111-4111-8111-111111111111', name: 'Corte', description: null, price: 50, duration_minutes: 30, active: true },
  appointment: { id: '33333333-3333-4333-8333-333333333333', service_id: '22222222-2222-4222-8222-222222222222', client_name: 'Ana', client_phone: '11999999999', scheduled_at: '2026-12-01T10:00:00Z', status: 'agendado', notes: null },
  categoryRepo: {} as Record<string, ReturnType<typeof vi.fn>>,
  serviceRepo: {} as Record<string, ReturnType<typeof vi.fn>>,
  appointmentRepo: {} as Record<string, ReturnType<typeof vi.fn>>,
}));

Object.assign(db.categoryRepo, {
  findAll: vi.fn(async () => [db.category]), findById: vi.fn(async () => db.category),
  create: vi.fn(async () => db.category), update: vi.fn(async () => db.category), remove: vi.fn(async () => ({ id: db.category.id })),
});
Object.assign(db.serviceRepo, {
  findAll: vi.fn(async () => [db.service]), findById: vi.fn(async () => db.service),
  create: vi.fn(async () => db.service), update: vi.fn(async () => db.service), remove: vi.fn(async () => ({ id: db.service.id })),
});
Object.assign(db.appointmentRepo, {
  findAll: vi.fn(async () => [db.appointment]), findById: vi.fn(async () => db.appointment),
  findActiveByServiceId: vi.fn(async () => []), create: vi.fn(async () => db.appointment),
  update: vi.fn(async () => db.appointment), remove: vi.fn(async () => ({ id: db.appointment.id })),
});

vi.mock('../repositories/categoryRepository.js', () => ({ default: vi.fn(function CategoryRepositoryMock() { return db.categoryRepo; }) }));
vi.mock('../repositories/serviceRepository.js', () => ({ default: vi.fn(function ServiceRepositoryMock() { return db.serviceRepo; }) }));
vi.mock('../repositories/appointmentRepository.js', () => ({ default: vi.fn(function AppointmentRepositoryMock() { return db.appointmentRepo; }) }));

let app: (typeof import('../app.js'))['app'];
beforeAll(async () => ({ app } = await import('../app.js')));
beforeEach(() => {
  db.category.active = true;
  db.service.active = true;
  db.appointmentRepo.findActiveByServiceId.mockResolvedValue([]);
});

describe('Integração HTTP do CRUD das três entidades', () => {
  it('executa o ciclo CRUD de categorias e valida os dados de resposta', async () => {
    const created = await request(app).post('/categories').send({ name: 'Cabelo', description: 'Cuidados', active: true });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe('Cabelo');
    expect((await request(app).get('/categories')).body[0].id).toBe(db.category.id);
    expect((await request(app).get(`/categories/${db.category.id}`)).status).toBe(200);
    expect((await request(app).put(`/categories/${db.category.id}`).send({ name: 'Cabelo', active: true })).status).toBe(200);
    expect((await request(app).delete(`/categories/${db.category.id}`)).status).toBe(200);
  });

  it('executa o ciclo CRUD de serviços e confirma a categoria relacionada', async () => {
    const payload = { category_id: db.category.id, name: 'Corte', price: 50, duration_minutes: 30 };
    expect((await request(app).post('/services').send(payload)).status).toBe(201);
    expect((await request(app).get('/services')).body[0].category_id).toBe(db.category.id);
    expect((await request(app).get(`/services/${db.service.id}`)).status).toBe(200);
    expect((await request(app).put(`/services/${db.service.id}`).send(payload)).status).toBe(200);
    expect((await request(app).delete(`/services/${db.service.id}`)).status).toBe(200);
  });

  it('executa o ciclo CRUD de agendamentos e confirma o serviço relacionado', async () => {
    const payload = { service_id: db.service.id, client_name: 'Ana', client_phone: '11999999999', scheduled_at: '2026-12-01T10:00:00Z' };
    expect((await request(app).post('/appointments').send(payload)).status).toBe(201);
    expect((await request(app).get('/appointments')).body[0].service_id).toBe(db.service.id);
    expect((await request(app).get(`/appointments/${db.appointment.id}`)).body.client_name).toBe('Ana');
    expect((await request(app).put(`/appointments/${db.appointment.id}`).send(payload)).status).toBe(200);
    expect((await request(app).delete(`/appointments/${db.appointment.id}`)).status).toBe(200);
  });

  it('retorna status adequados para dados inválidos, recursos ausentes e conflito de horário', async () => {
    expect((await request(app).post('/categories').send({ name: '' })).status).toBe(400);
    expect((await request(app).post('/services').send({ category_id: db.category.id, name: 'X', price: 0, duration_minutes: 30 })).status).toBe(400);
    expect((await request(app).post('/appointments').send({ service_id: 'id', client_name: '', client_phone: '', scheduled_at: 'data inválida' })).status).toBe(400);
    expect((await request(app).get('/missing')).status).toBe(404);

    db.appointmentRepo.findActiveByServiceId.mockResolvedValue([
      { id: '44444444-4444-4444-8444-444444444444', scheduled_at: '2026-12-01T10:00:00Z', status: 'agendado' },
    ]);
    const conflict = await request(app).post('/appointments').send({ service_id: db.service.id, client_name: 'Bia', client_phone: '11999999998', scheduled_at: '2026-12-01T10:15:00Z' });
    expect(conflict.status).toBe(409);
  });

  it('retorna 400 para associação com categoria ou serviço inativo', async () => {
    db.category.active = false;
    const service = await request(app).post('/services').send({ category_id: db.category.id, name: 'Corte', price: 50, duration_minutes: 30 });
    expect(service.status).toBe(400);

    db.service.active = false;
    const appointment = await request(app).post('/appointments').send({ service_id: db.service.id, client_name: 'Ana', client_phone: '11999999999', scheduled_at: '2026-12-01T10:00:00Z' });
    expect(appointment.status).toBe(400);
  });

  it('retorna JSON para corpo malformado e disponibiliza a especificação OpenAPI', async () => {
    const malformed = await request(app).post('/categories').set('Content-Type', 'application/json').send('{');
    expect(malformed.status).toBe(400);
    expect(malformed.body.message).toContain('JSON inválido');

    const response = await request(app).get('/api-docs.json');
    expect(response.status).toBe(200);
    expect(response.body.paths['/appointments/{id}'].put).toBeDefined();
    expect(response.body.paths['/categories'].post).toBeDefined();
  });
});
