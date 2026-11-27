import CategoryRepository from '../repositories/categoryRepository.js';
import type { CategoryData } from '../models/categoryModel.js';

/** Coordena os casos de uso de categoria e a persistência do repositório. */
export default class CategoryService {
  constructor(private readonly repository = new CategoryRepository()) {}
  findAll() { return this.repository.findAll(); }
  findById(id: string) { return this.repository.findById(id); }
  create(data: CategoryData) { return this.repository.create(data); }
  update(id: string, data: CategoryData) { return this.repository.update(id, data); }
  remove(id: string) { return this.repository.remove(id); }
}
