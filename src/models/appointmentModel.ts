import ValidationError from '../errors/ValidationError.js';

export type AppointmentStatus = 'agendado' | 'concluido' | 'cancelado';

export type AppointmentData = {
  service_id: string;
  client_name: string;
  client_phone: string;
  scheduled_at: string;
  status?: AppointmentStatus;
  notes?: string;
};

/** Entidade Agendamento com estado encapsulado e ações de domínio. */
export default class AppointmentModel {
  private _id: string;
  private _serviceId: string;
  private _clientName: string;
  private _clientPhone: string;
  private _scheduledAt: string;
  private _status: AppointmentStatus;
  private _notes: string | null;

  constructor(
    id: string,
    serviceId: string,
    clientName: string,
    clientPhone: string,
    scheduledAt: string,
    status: AppointmentStatus,
    notes: string | null,
  ) {
    this._id = id;
    this._serviceId = '';
    this._clientName = '';
    this._clientPhone = '';
    this._scheduledAt = '';
    this._status = 'agendado';
    this._notes = null;

    this.changeService(serviceId);
    this.changeClient(clientName, clientPhone);
    this.reschedule(scheduledAt);
    this.changeStatus(status);
    this.changeNotes(notes);
  }

  get id(): string { return this._id; }
  get service_id(): string { return this._serviceId; }
  get client_name(): string { return this._clientName; }
  get client_phone(): string { return this._clientPhone; }
  get scheduled_at(): string { return this._scheduledAt; }
  get status(): AppointmentStatus { return this._status; }
  get notes(): string | null { return this._notes; }

  getId(): string { return this._id; }
  getServiceId(): string { return this._serviceId; }
  getClientName(): string { return this._clientName; }
  getClientPhone(): string { return this._clientPhone; }
  getScheduledAt(): string { return this._scheduledAt; }
  getStatus(): AppointmentStatus { return this._status; }
  getNotes(): string | null { return this._notes; }

  changeService(serviceId: string): void {
    if (typeof serviceId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(serviceId)) {
      throw new ValidationError('Informe um UUID válido para o serviço do agendamento.');
    }
    this._serviceId = serviceId;
  }

  changeClient(name: string, phone: string): void {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) {
      throw new ValidationError('O nome do cliente deve ter entre 1 e 120 caracteres.');
    }
    if (typeof phone !== 'string' || !phone.trim() || phone.trim().length > 20) {
      throw new ValidationError('O telefone deve ter entre 1 e 20 caracteres.');
    }
    this._clientName = name.trim();
    this._clientPhone = phone.trim();
  }

  reschedule(scheduledAt: string): void {
    if (typeof scheduledAt !== 'string' || !Number.isFinite(Date.parse(scheduledAt))) {
      throw new ValidationError('Informe uma data e horário válidos para o agendamento.');
    }
    this._scheduledAt = scheduledAt;
  }

  changeStatus(status: AppointmentStatus): void {
    if (!['agendado', 'concluido', 'cancelado'].includes(status)) {
      throw new ValidationError('O status do agendamento é inválido.');
    }
    this._status = status;
  }

  cancel(): void { this._status = 'cancelado'; }
  complete(): void { this._status = 'concluido'; }

  changeNotes(notes: string | null): void {
    if (notes !== null && typeof notes !== 'string') {
      throw new ValidationError('As observações devem ser um texto.');
    }
    this._notes = notes?.trim() || null;
  }

  toJSON() {
    return {
      id: this._id,
      service_id: this._serviceId,
      client_name: this._clientName,
      client_phone: this._clientPhone,
      scheduled_at: this._scheduledAt,
      status: this._status,
      notes: this._notes,
    };
  }
}
