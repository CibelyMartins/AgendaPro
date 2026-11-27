import AppointmentRepository from '../repositories/appointmentRepository.js';
import ServiceRepository from '../repositories/serviceRepository.js';
import type { AppointmentData } from '../models/appointmentModel.js';
import AppointmentRules from './appointmentRules.js';
import DomainError from './domainError.js';

/** Casos de uso e regras da agenda: serviço ativo, conflitos e persistência. */
export default class AppointmentService {
  constructor(
    private readonly repository = new AppointmentRepository(),
    private readonly services = new ServiceRepository(),
  ) {}

  findAll() { return this.repository.findAll(); }
  findById(id: string) { return this.repository.findById(id); }

  async hasScheduleConflict(data: AppointmentData, durationMinutes: number, ignoredId?: string) {
    if (data.status === 'cancelado') return false;
    const appointments = await this.repository.findActiveByServiceId(data.service_id, ignoredId);
    return AppointmentRules.overlaps(data.scheduled_at, durationMinutes, appointments);
  }

  private validateDate(data: AppointmentData) {
    if (!Number.isFinite(Date.parse(data.scheduled_at))) {
      throw new DomainError(400, 'Informe uma data e horário válidos para o agendamento.');
    }
  }

  private async requireBookableService(data: AppointmentData) {
    const service = await this.services.findById(data.service_id);
    if (!service) throw new DomainError(404, 'Serviço não encontrado.');
    if (!service.active && data.status !== 'cancelado') {
      throw new DomainError(400, 'Não é possível agendar um serviço inativo.');
    }
    return service;
  }

  async create(data: AppointmentData) {
    this.validateDate(data);
    const service = await this.requireBookableService(data);
    if (await this.hasScheduleConflict(data, service.duration_minutes)) {
      throw new DomainError(409, 'Já existe um agendamento que ocupa este horário para o serviço informado.');
    }
    try {
      return await this.repository.create(data);
    } catch (error) {
      if (this.databaseCode(error) === '23505') {
        throw new DomainError(409, 'Já existe um agendamento para este serviço neste horário.');
      }
      throw error;
    }
  }

  async update(id: string, data: AppointmentData) {
    this.validateDate(data);
    if (!await this.repository.findById(id)) throw new DomainError(404, 'Agendamento não encontrado.');
    const service = await this.requireBookableService(data);
    if (await this.hasScheduleConflict(data, service.duration_minutes, id)) {
      throw new DomainError(409, 'Já existe um agendamento que ocupa este horário para o serviço informado.');
    }
    try {
      return await this.repository.update(id, data);
    } catch (error) {
      if (this.databaseCode(error) === '23505') {
        throw new DomainError(409, 'Já existe um agendamento para este serviço neste horário.');
      }
      throw error;
    }
  }

  remove(id: string) { return this.repository.remove(id); }

  private databaseCode(error: unknown) {
    return typeof error === 'object' && error !== null && 'code' in error
      ? (error as { code?: string }).code
      : undefined;
  }
}
