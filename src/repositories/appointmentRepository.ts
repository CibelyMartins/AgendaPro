import supabase from '../config/supabase.js';
import AppointmentModel, { type AppointmentData, type AppointmentStatus } from '../models/appointmentModel.js';

type AppointmentRow = {
  id: string; service_id: string; client_name: string; client_phone: string;
  scheduled_at: string; status: AppointmentStatus; notes: string | null;
};
const toAppointment = (row: AppointmentRow) => new AppointmentModel(
  row.id, row.service_id, row.client_name, row.client_phone, row.scheduled_at, row.status, row.notes,
);

/** Única camada responsável pelas consultas de agendamentos no Supabase. */
export default class AppointmentRepository {
  async findAll() {
    const { data, error } = await supabase.from('appointments').select('*').order('scheduled_at');
    if (error) throw error;
    return ((data ?? []) as AppointmentRow[]).map(toAppointment);
  }

  async findById(id: string) {
    const { data, error } = await supabase.from('appointments').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? toAppointment(data as AppointmentRow) : null;
  }

  async findActiveByServiceId(serviceId: string, ignoredId?: string) {
    let query = supabase.from('appointments').select('id, scheduled_at, status')
      .eq('service_id', serviceId).neq('status', 'cancelado');
    if (ignoredId) query = query.neq('id', ignoredId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as Pick<AppointmentRow, 'id' | 'scheduled_at' | 'status'>[];
  }

  async create(values: AppointmentData) {
    const { data, error } = await supabase.from('appointments').insert({
      ...values,
      status: values.status ?? 'agendado',
      notes: values.notes ?? null,
    }).select().single();
    if (error) throw error;
    return toAppointment(data as AppointmentRow);
  }

  async update(id: string, values: AppointmentData) {
    const { data, error } = await supabase.from('appointments').update({
      ...values,
      status: values.status ?? 'agendado',
      notes: values.notes ?? null,
    }).eq('id', id).select().maybeSingle();
    if (error) throw error;
    return data ? toAppointment(data as AppointmentRow) : null;
  }

  async remove(id: string) {
    const { data, error } = await supabase.from('appointments').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data as { id: string } | null;
  }
}
