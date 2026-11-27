/** Erro de regra de negócio convertido pelo controller em uma resposta HTTP. */
export default class DomainError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = 'DomainError';
  }
}
