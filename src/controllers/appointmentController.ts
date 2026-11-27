import type { Request, Response } from 'express';
import type { AppointmentData, AppointmentStatus } from '../models/appointmentModel.js';
import AppointmentService from '../services/appointmentService.js';
import DomainError from '../services/domainError.js';

type IdParams = { id: string };
const appointmentService = new AppointmentService();

function validateAppointment(body: unknown): AppointmentData | null {
  if (!body || typeof body !== 'object') return null;

  const { service_id, client_name, client_phone, scheduled_at, status, notes } = body as Record<string, unknown>;
  const validStatuses: AppointmentStatus[] = ['agendado', 'concluido', 'cancelado'];
  const appointmentStatus = status ?? 'agendado';

  if (typeof service_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(service_id)) return null;
  if (typeof client_name !== 'string' || !client_name.trim() || client_name.trim().length > 120) return null;
  if (typeof client_phone !== 'string' || !client_phone.trim() || client_phone.trim().length > 20) return null;
  if (typeof scheduled_at !== 'string' || Number.isNaN(Date.parse(scheduled_at))) return null;
  if (typeof appointmentStatus !== 'string' || !validStatuses.includes(appointmentStatus as AppointmentStatus)) return null;
  if (notes !== undefined && typeof notes !== 'string') return null;

  return {
    service_id,
    client_name: client_name.trim(),
    client_phone: client_phone.trim(),
    scheduled_at,
    status: appointmentStatus as AppointmentStatus,
    notes: notes as string | undefined,
  };
}

async function getAll(_request: Request, response: Response) {
  try {
    const appointments = await appointmentService.findAll();
    return response.status(200).json(appointments);
  } catch (error) {
    console.error('Erro ao buscar agendamentos:', error);
    return response.status(500).json({ message: 'Erro ao buscar agendamentos.' });
  }
}

async function getById(request: Request<IdParams>, response: Response) {
  try {
    const appointment = await appointmentService.findById(request.params.id);

    if (!appointment) {
      return response.status(404).json({ message: 'Agendamento não encontrado.' });
    }

    return response.status(200).json(appointment);
  } catch (error) {
    console.error('Erro ao buscar agendamento:', error);
    return response.status(500).json({ message: 'Erro ao buscar agendamento.' });
  }
}

async function create(request: Request, response: Response) {
  const appointmentData = validateAppointment(request.body);

  if (!appointmentData) {
    return response.status(400).json({ message: 'Informe dados válidos para o agendamento.' });
  }

  try {
    const appointment = await appointmentService.create(appointmentData);
    return response.status(201).json(appointment);
  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    if (error instanceof DomainError) return response.status(error.statusCode).json({ message: error.message });
    return response.status(500).json({ message: 'Erro ao criar agendamento.' });
  }
}

async function update(request: Request<IdParams>, response: Response) {
  const appointmentData = validateAppointment(request.body);

  if (!appointmentData) {
    return response.status(400).json({ message: 'Informe dados válidos para o agendamento.' });
  }

  try {
    const appointment = await appointmentService.update(request.params.id, appointmentData);

    if (!appointment) {
      return response.status(404).json({ message: 'Agendamento não encontrado.' });
    }

    return response.status(200).json(appointment);
  } catch (error) {
    console.error('Erro ao atualizar agendamento:', error);
    if (error instanceof DomainError) return response.status(error.statusCode).json({ message: error.message });
    return response.status(500).json({ message: 'Erro ao atualizar agendamento.' });
  }
}

async function remove(request: Request<IdParams>, response: Response) {
  try {
    const appointment = await appointmentService.remove(request.params.id);

    if (!appointment) {
      return response.status(404).json({ message: 'Agendamento não encontrado.' });
    }

    return response.status(200).json({ message: 'Agendamento removido com sucesso.' });
  } catch (error) {
    console.error('Erro ao remover agendamento:', error);
    return response.status(500).json({ message: 'Erro ao remover agendamento.' });
  }
}

export default { getAll, getById, create, update, remove };
