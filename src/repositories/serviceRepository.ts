import supabase from '../config/supabase.js';
import ServiceModel, { type ServiceData } from '../models/serviceModel.js';

type ServiceRow = {
  id: string; category_id: string; name: string; description: string | null;
  price: number; duration_minutes: number; active: boolean;
};
const toService = (row: ServiceRow) => new ServiceModel(
  row.id, row.category_id, row.name, row.description, Number(row.price), row.duration_minutes, row.active,
);

/** Única camada responsável pelas consultas de serviços no Supabase. */
export default class ServiceRepository {
  async findAll() {
    const { data, error } = await supabase.from('services').select('*').order('name');
    if (error) throw error;
    return ((data ?? []) as ServiceRow[]).map(toService);
  }

  async findById(id: string) {
    const { data, error } = await supabase.from('services').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? toService(data as ServiceRow) : null;
  }

  async create(values: ServiceData) {
    const { data, error } = await supabase.from('services').insert({
      ...values,
      description: values.description ?? null,
      active: values.active ?? true,
    }).select().single();
    if (error) throw error;
    return toService(data as ServiceRow);
  }

  async update(id: string, values: ServiceData) {
    const { data, error } = await supabase.from('services').update({
      ...values,
      description: values.description ?? null,
      active: values.active ?? true,
    }).eq('id', id).select().maybeSingle();
    if (error) throw error;
    return data ? toService(data as ServiceRow) : null;
  }

  async remove(id: string) {
    const { data, error } = await supabase.from('services').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data as { id: string } | null;
  }
}
