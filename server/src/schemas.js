import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTITIES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'entities');

// Carrega os esquemas das tabelas (um .jsonc por entidade), herdados da plataforma antiga.
export function loadSchemas(dir = ENTITIES_DIR) {
  const schemas = {};
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.jsonc'))) {
    const raw = readFileSync(join(dir, file), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const schema = JSON.parse(raw);
    schemas[schema.name] = schema;
  }
  return schemas;
}

const TYPE_CHECKS = {
  string: (v) => typeof v === 'string',
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  integer: (v) => Number.isInteger(v),
  boolean: (v) => typeof v === 'boolean',
  array: (v) => Array.isArray(v),
  object: (v) => typeof v === 'object' && !Array.isArray(v),
};

// Validação leve: tipos e enums dos campos declarados, e obrigatórios na criação.
// Campos fora do esquema são aceitos, como na plataforma antiga, para não perder dados que a tela envia.
export function validate(schema, data, { partial }) {
  const errors = [];
  const props = schema.properties || {};
  for (const [field, value] of Object.entries(data)) {
    const def = props[field];
    if (!def || value === null || value === undefined) continue;
    const check = TYPE_CHECKS[def.type];
    if (check && !check(value)) errors.push(`${field} deve ser do tipo ${def.type}`);
    else if (def.enum && !def.enum.includes(value) && value !== '') errors.push(`${field} tem valor inválido`);
  }
  if (!partial) {
    for (const field of schema.required || []) {
      if (data[field] === undefined || data[field] === null || data[field] === '') errors.push(`${field} é obrigatório`);
    }
  }
  return errors;
}

// Valores padrão declarados no esquema, aplicados na criação.
export function applyDefaults(schema, data) {
  const out = { ...data };
  for (const [field, def] of Object.entries(schema.properties || {})) {
    if (out[field] === undefined && def.default !== undefined) out[field] = structuredClone(def.default);
  }
  return out;
}
