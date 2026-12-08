const registry = new Map();

export const object = (properties = {}, required = []) => ({ type: "object", properties, required });
export const string = { type: "string", minLength: 1 };
export const boolean = { type: "boolean" };
export const number = { type: "number" };
export const array = (items) => ({ type: "array", items });

export function register({ name, version = 1, description, input = object(), output = {}, handler, sideEffects = "none" }) {
  if (registry.has(name)) throw new Error(`Duplicate function: ${name}`);
  registry.set(name, { name, version, description, input, output, handler, sideEffects });
}

export function list() {
  return [...registry.values()].map(({ handler, ...metadata }) => structuredClone(metadata));
}

export function find(name) {
  return registry.get(name);
}

export function validate(schema, value, path = "input") {
  if (schema.anyOf) {
    if (!schema.anyOf.some((option) => !validate(option, value, path))) return `${path} has an invalid type or value.`;
    return;
  }
  if (schema.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return `${path} must be an object.`;
    for (const key of schema.required || []) {
      if (!Object.hasOwn(value, key)) return `${path}.${key} is required.`;
    }
    if (!schema.properties) return;
    for (const [key, entry] of Object.entries(value)) {
      if (!Object.hasOwn(schema.properties, key)) return `${path}.${key} is unknown.`;
      const error = validate(schema.properties[key], entry, `${path}.${key}`);
      if (error) return error;
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(value)) return `${path} must be an array.`;
    for (let index = 0; index < value.length; index++) {
      const error = validate(schema.items, value[index], `${path}[${index}]`);
      if (error) return error;
    }
  } else if (schema.type === "number" && !Number.isFinite(value)) {
    return `${path} must be a finite number.`;
  } else if (schema.type && typeof value !== schema.type) {
    return `${path} must be a ${schema.type}.`;
  } else if (schema.minLength && value.trim().length < schema.minLength) {
    return `${path} must not be empty.`;
  }
  if (schema.enum && !schema.enum.includes(value)) return `${path} has an invalid value.`;
}
