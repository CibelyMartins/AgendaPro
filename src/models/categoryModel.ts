import ValidationError from '../errors/ValidationError.js';

export type CategoryData = {
  name: string;
  description?: string;
  active?: boolean;
};

/** Entidade Categoria com estado encapsulado e operações de domínio. */
export default class CategoryModel {
  private _id: string;
  private _name: string;
  private _description: string | null;
  private _active: boolean;

  constructor(
    id: string,
    name: string,
    description: string | null,
    active: boolean,
  ) {
    this._id = id;
    this._name = '';
    this._description = null;
    this._active = true;

    this.rename(name);
    this.changeDescription(description);
    this.changeActiveStatus(active);
  }

  get id(): string { return this._id; }
  get name(): string { return this._name; }
  get description(): string | null { return this._description; }
  get active(): boolean { return this._active; }

  getId(): string { return this._id; }
  getName(): string { return this._name; }
  getDescription(): string | null { return this._description; }
  isActive(): boolean { return this._active; }

  rename(name: string): void {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      throw new ValidationError('O nome da categoria deve ter entre 1 e 100 caracteres.');
    }
    this._name = name.trim();
  }

  changeDescription(description: string | null): void {
    if (description !== null && typeof description !== 'string') {
      throw new ValidationError('A descrição da categoria deve ser um texto.');
    }
    this._description = description?.trim() || null;
  }

  activate(): void { this._active = true; }
  deactivate(): void { this._active = false; }

  private changeActiveStatus(active: boolean): void {
    if (typeof active !== 'boolean') {
      throw new ValidationError('O status da categoria deve ser verdadeiro ou falso.');
    }
    if (active) this.activate();
    else this.deactivate();
  }

  /** Mantém os nomes de campos da API ao serializar a entidade como JSON. */
  toJSON() {
    return {
      id: this._id,
      name: this._name,
      description: this._description,
      active: this._active,
    };
  }
}
