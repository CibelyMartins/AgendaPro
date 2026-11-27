import CategoryRepository from '../repositories/categoryRepository.js';
import ServiceRepository from '../repositories/serviceRepository.js';
import type { ServiceData } from '../models/serviceModel.js';
import DomainError from './domainError.js';

/** Regras e casos de uso para serviços, mantendo o controller focado em HTTP. */
export default class ServiceService {
  constructor(
    private readonly repository = new ServiceRepository(),
    private readonly categories = new CategoryRepository(),
  ) {}

  findAll() { return this.repository.findAll(); }
  findById(id: string) { return this.repository.findById(id); }

  private validateBusinessRules(data: ServiceData) {
    if (!Number.isFinite(data.price) || data.price <= 0) {
      throw new DomainError(400, 'O preço do serviço deve ser maior que zero.');
    }
    if (!Number.isInteger(data.duration_minutes) || data.duration_minutes <= 0) {
      throw new DomainError(400, 'A duração deve ser um número inteiro maior que zero.');
    }
  }

  private async requireActiveCategory(categoryId: string) {
    const category = await this.categories.findById(categoryId);
    if (!category) throw new DomainError(404, 'Categoria não encontrada.');
    if (!category.active) throw new DomainError(400, 'Não é possível vincular um serviço a uma categoria inativa.');
  }

  async create(data: ServiceData) {
    this.validateBusinessRules(data);
    await this.requireActiveCategory(data.category_id);
    return this.repository.create(data);
  }

  async update(id: string, data: ServiceData) {
    this.validateBusinessRules(data);
    if (!await this.repository.findById(id)) throw new DomainError(404, 'Serviço não encontrado.');
    await this.requireActiveCategory(data.category_id);
    return this.repository.update(id, data);
  }

  async remove(id: string) {
    try {
      return await this.repository.remove(id);
    } catch (error) {
      if (this.databaseCode(error) === '23503') {
        throw new DomainError(409, 'Não é possível excluir um serviço que possui agendamentos.');
      }
      throw error;
    }
  }

  private databaseCode(error: unknown) {
    return typeof error === 'object' && error !== null && 'code' in error
      ? (error as { code?: string }).code
      : undefined;
  }
}
