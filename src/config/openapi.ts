const json = (schema: unknown) => ({ content: { 'application/json': { schema } } });
const errorResponse = (description: string) => ({
  description,
  ...json({ $ref: '#/components/schemas/Error' }),
});

const resources = [
  {
    path: '/categories', item: 'Category', input: 'CategoryInput', tag: 'Categorias', singular: 'categoria',
    description: 'Organiza os serviços oferecidos pela empresa.',
    example: { name: 'Cortes de cabelo', description: 'Cortes e finalização', active: true },
    createExtra: { '409': errorResponse('Já existe uma categoria com esse nome.') },
    updateExtra: { '409': errorResponse('Já existe uma categoria com esse nome.') },
  },
  {
    path: '/services', item: 'Service', input: 'ServiceInput', tag: 'Serviços', singular: 'serviço',
    description: 'Representa um serviço vinculado a uma categoria.',
    example: { category_id: '11111111-1111-4111-8111-111111111111', name: 'Corte feminino', description: 'Corte e finalização', price: 80, duration_minutes: 60, active: true },
    createExtra: { '404': errorResponse('A categoria informada não existe.'), '409': errorResponse('Conflito com uma regra de integridade.') },
    updateExtra: { '404': errorResponse('O serviço ou a categoria informada não existe.'), '409': errorResponse('Conflito com uma regra de integridade.') },
  },
  {
    path: '/appointments', item: 'Appointment', input: 'AppointmentInput', tag: 'Agendamentos', singular: 'agendamento',
    description: 'Reserva um horário para um cliente em um serviço.',
    example: { service_id: '22222222-2222-4222-8222-222222222222', client_name: 'Maria Silva', client_phone: '11999999999', scheduled_at: '2026-12-05T14:00:00-03:00', status: 'agendado', notes: 'Atendimento à tarde' },
    createExtra: { '404': errorResponse('O serviço informado não existe.'), '409': errorResponse('O horário conflita com outro agendamento.') },
    updateExtra: { '404': errorResponse('O agendamento ou o serviço informado não existe.'), '409': errorResponse('O horário conflita com outro agendamento.') },
  },
];

const paths: Record<string, unknown> = {};
for (const resource of resources) {
  paths[resource.path] = {
    get: {
      tags: [resource.tag], operationId: `listar${resource.item}`,
      summary: `Lista ${resource.singular}s`, description: resource.description,
      responses: {
        '200': { description: `Lista de ${resource.singular}s.`, ...json({ type: 'array', items: { $ref: `#/components/schemas/${resource.item}` } }) },
        '500': errorResponse('Erro inesperado do servidor.'),
      },
    },
    post: {
      tags: [resource.tag], operationId: `criar${resource.item}`,
      summary: `Cria ${resource.singular}`, description: resource.description,
      requestBody: { required: true, content: { 'application/json': {
        schema: { $ref: `#/components/schemas/${resource.input}` },
        examples: { exemplo: { summary: `Exemplo de ${resource.singular}`, value: resource.example } },
      } } },
      responses: {
        '201': { description: `${resource.singular} criado com sucesso.`, ...json({ $ref: `#/components/schemas/${resource.item}` }) },
        '400': errorResponse('Os dados enviados são inválidos.'),
        ...resource.createExtra,
        '500': errorResponse('Erro inesperado do servidor.'),
      },
    },
  };
  paths[`${resource.path}/{id}`] = {
    parameters: [{ name: 'id', in: 'path', required: true, description: `UUID da ${resource.singular}.`, schema: { type: 'string', format: 'uuid' } }],
    get: {
      tags: [resource.tag], operationId: `consultar${resource.item}`,
      summary: `Consulta ${resource.singular} pelo UUID`,
      responses: {
        '200': { description: `${resource.singular} encontrado.`, ...json({ $ref: `#/components/schemas/${resource.item}` }) },
        '404': errorResponse(`${resource.singular} não encontrado.`),
        '500': errorResponse('Erro inesperado do servidor.'),
      },
    },
    put: {
      tags: [resource.tag], operationId: `atualizar${resource.item}`,
      summary: `Atualiza ${resource.singular}`, description: 'Substitui os campos editáveis do recurso.',
      requestBody: { required: true, content: { 'application/json': {
        schema: { $ref: `#/components/schemas/${resource.input}` },
        examples: { exemplo: { summary: `Exemplo de atualização de ${resource.singular}`, value: resource.example } },
      } } },
      responses: {
        '200': { description: `${resource.singular} atualizado.`, ...json({ $ref: `#/components/schemas/${resource.item}` }) },
        '400': errorResponse('Os dados enviados são inválidos.'),
        ...resource.updateExtra,
        '500': errorResponse('Erro inesperado do servidor.'),
      },
    },
    delete: {
      tags: [resource.tag], operationId: `remover${resource.item}`,
      summary: `Remove ${resource.singular}`,
      responses: {
        '200': { description: `${resource.singular} removido.`, ...json({ $ref: '#/components/schemas/Message' }) },
        '404': errorResponse(`${resource.singular} não encontrado.`),
        '409': errorResponse('Existem registros relacionados que impedem a exclusão.'),
        '500': errorResponse('Erro inesperado do servidor.'),
      },
    },
  };
}

export default {
  openapi: '3.0.3',
  info: {
    title: 'AgendaPro API', version: '1.0.0',
    description: 'API REST para categorias, serviços e agendamentos com Supabase/PostgreSQL.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  tags: resources.map(({ tag, description }) => ({ name: tag, description })),
  paths,
  components: {
    schemas: {
      CategoryInput: { type: 'object', required: ['name'], properties: {
        name: { type: 'string', maxLength: 100, example: 'Cortes de cabelo' },
        description: { type: 'string', nullable: true, example: 'Cortes e finalização' },
        active: { type: 'boolean', default: true, example: true },
      } },
      Category: { allOf: [{ $ref: '#/components/schemas/CategoryInput' }, { type: 'object', required: ['id', 'active'], properties: { id: { type: 'string', format: 'uuid' } } }] },
      ServiceInput: { type: 'object', required: ['category_id', 'name', 'price', 'duration_minutes'], properties: {
        category_id: { type: 'string', format: 'uuid' }, name: { type: 'string', maxLength: 100 },
        description: { type: 'string', nullable: true }, price: { type: 'number', exclusiveMinimum: 0 },
        duration_minutes: { type: 'integer', minimum: 1 }, active: { type: 'boolean', default: true },
      } },
      Service: { allOf: [{ $ref: '#/components/schemas/ServiceInput' }, { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } }] },
      AppointmentInput: { type: 'object', required: ['service_id', 'client_name', 'client_phone', 'scheduled_at'], properties: {
        service_id: { type: 'string', format: 'uuid' }, client_name: { type: 'string', maxLength: 120 },
        client_phone: { type: 'string', maxLength: 20 }, scheduled_at: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['agendado', 'concluido', 'cancelado'], default: 'agendado' }, notes: { type: 'string', nullable: true },
      } },
      Appointment: { allOf: [{ $ref: '#/components/schemas/AppointmentInput' }, { type: 'object', required: ['id'], properties: { id: { type: 'string', format: 'uuid' } } }] },
      Error: { type: 'object', required: ['message'], properties: { message: { type: 'string', example: 'Recurso não encontrado.' } } },
      Message: { type: 'object', required: ['message'], properties: { message: { type: 'string', example: 'Registro removido com sucesso.' } } },
    },
  },
};
