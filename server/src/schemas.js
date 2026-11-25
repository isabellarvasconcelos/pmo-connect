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

// Formatos de texto aceitos em "format": dia que existe no calendário, em dd/mm/aaaa (data-br) ou aaaa-mm-dd (data-iso).
const FORMATS = {
  'data-iso': (v) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return Boolean(m) && FORMATS['data-br'](`${m[3]}/${m[2]}/${m[1]}`);
  },
  'data-br': (v) => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
    if (!m) return false;
    const [d, mes, a] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(a, mes - 1, d));
    return dt.getUTCFullYear() === a && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === d;
  },
};

// Validação leve: tipos, enums, limites de números e formatos dos campos declarados, e obrigatórios na criação.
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
    else if (def.type === 'number' && ((def.minimum !== undefined && value < def.minimum) || (def.maximum !== undefined && value > def.maximum))) errors.push(`${field} está fora do intervalo`);
    else if (def.format && FORMATS[def.format] && value !== '' && !FORMATS[def.format](value)) errors.push(`${field} tem formato inválido`);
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
