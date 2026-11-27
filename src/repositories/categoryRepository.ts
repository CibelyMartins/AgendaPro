import supabase from '../config/supabase.js';
import CategoryModel, { type CategoryData } from '../models/categoryModel.js';

type CategoryRow = { id: string; name: string; description: string | null; active: boolean };
const toCategory = (row: CategoryRow) => new CategoryModel(row.id, row.name, row.description, row.active);

/** Única camada responsável pelas consultas de categorias no Supabase. */
export default class CategoryRepository {
  async findAll() {
    const { data, error } = await supabase.from('categories').select('*').order('name');
    if (error) throw error;
    return ((data ?? []) as CategoryRow[]).map(toCategory);
  }

  async findById(id: string) {
    const { data, error } = await supabase.from('categories').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? toCategory(data as CategoryRow) : null;
  }

  async create(values: CategoryData) {
    const { data, error } = await supabase.from('categories').insert({
      name: values.name,
      description: values.description ?? null,
      active: values.active ?? true,
    }).select().single();
    if (error) throw error;
    return toCategory(data as CategoryRow);
  }

  async update(id: string, values: CategoryData) {
    const { data, error } = await supabase.from('categories').update({
      name: values.name,
      description: values.description ?? null,
      active: values.active ?? true,
    }).eq('id', id).select().maybeSingle();
    if (error) throw error;
    return data ? toCategory(data as CategoryRow) : null;
  }

  async remove(id: string) {
    const { data, error } = await supabase.from('categories').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data as { id: string } | null;
  }
}
