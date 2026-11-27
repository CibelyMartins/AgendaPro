import ValidationError from '../errors/ValidationError.js';

export type ServiceData = {
  category_id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  active?: boolean;
};

/** Entidade Serviço com estado encapsulado e operações de domínio. */
export default class ServiceModel {
  private _id: string;
  private _categoryId: string;
  private _name: string;
  private _description: string | null;
  private _price: number;
  private _durationMinutes: number;
  private _active: boolean;

  constructor(
    id: string,
    categoryId: string,
    name: string,
    description: string | null,
    price: number,
    durationMinutes: number,
    active: boolean,
  ) {
    this._id = id;
    this._categoryId = '';
    this._name = '';
    this._description = null;
    this._price = 0;
    this._durationMinutes = 1;
    this._active = true;

    this.changeCategory(categoryId);
    this.rename(name);
    this.changeDescription(description);
    this.changePrice(price);
    this.changeDuration(durationMinutes);
    this.changeActiveStatus(active);
  }

  get id(): string { return this._id; }
  get category_id(): string { return this._categoryId; }
  get name(): string { return this._name; }
  get description(): string | null { return this._description; }
  get price(): number { return this._price; }
  get duration_minutes(): number { return this._durationMinutes; }
  get active(): boolean { return this._active; }

  getId(): string { return this._id; }
  getCategoryId(): string { return this._categoryId; }
  getName(): string { return this._name; }
  getDescription(): string | null { return this._description; }
  getPrice(): number { return this._price; }
  getDurationMinutes(): number { return this._durationMinutes; }
  isActive(): boolean { return this._active; }

  changeCategory(categoryId: string): void {
    if (typeof categoryId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) {
      throw new ValidationError('Informe um UUID válido para a categoria do serviço.');
    }
    this._categoryId = categoryId;
  }

  rename(name: string): void {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      throw new ValidationError('O nome do serviço deve ter entre 1 e 100 caracteres.');
    }
    this._name = name.trim();
  }

  changeDescription(description: string | null): void {
    if (description !== null && typeof description !== 'string') {
      throw new ValidationError('A descrição do serviço deve ser um texto.');
    }
    this._description = description?.trim() || null;
  }

  changePrice(price: number): void {
    if (!Number.isFinite(price) || price <= 0) {
      throw new ValidationError('O preço do serviço deve ser maior que zero.');
    }
    this._price = price;
  }

  changeDuration(durationMinutes: number): void {
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      throw new ValidationError('A duração deve ser um número inteiro maior que zero.');
    }
    this._durationMinutes = durationMinutes;
  }

  activate(): void { this._active = true; }
  deactivate(): void { this._active = false; }

  private changeActiveStatus(active: boolean): void {
    if (typeof active !== 'boolean') {
      throw new ValidationError('O status do serviço deve ser verdadeiro ou falso.');
    }
    if (active) this.activate();
    else this.deactivate();
  }

  toJSON() {
    return {
      id: this._id,
      category_id: this._categoryId,
      name: this._name,
      description: this._description,
      price: this._price,
      duration_minutes: this._durationMinutes,
      active: this._active,
    };
  }
}
