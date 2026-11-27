/** Erro lançado quando uma entidade recebe dados que violam suas regras. */
export default class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
