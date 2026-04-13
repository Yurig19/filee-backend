type PrimitiveType = 'string' | 'number' | 'boolean' | 'null';

type JsonPropertySchema = {
  type?: PrimitiveType | readonly PrimitiveType[] | string | readonly string[];
  enum?: readonly unknown[];
  const?: unknown;
  minLength?: number;
  minimum?: number;
};

type JsonObjectSchema = {
  type: string;
  properties: Record<string, JsonPropertySchema>;
  required?: readonly string[];
  additionalProperties?: boolean;
};

export function validateAgainstSchema(
  schema: JsonObjectSchema,
  payload: unknown
): string[] {
  const errors: string[] = [];

  if (!isObject(payload)) {
    return ['payload must be an object'];
  }

  if (schema.type !== 'object') {
    return ['schema type must be object'];
  }

  const requiredFields = schema.required ?? [];

  for (const requiredField of requiredFields) {
    if (!(requiredField in payload)) {
      errors.push(`${requiredField} is required`);
    }
  }

  if (schema.additionalProperties === false) {
    for (const field of Object.keys(payload)) {
      if (!(field in schema.properties)) {
        errors.push(`${field} is not allowed`);
      }
    }
  }

  for (const [fieldName, fieldSchema] of Object.entries(schema.properties)) {
    if (!(fieldName in payload)) {
      continue;
    }

    const fieldValue = payload[fieldName];
    validateField(fieldName, fieldValue, fieldSchema, errors);
  }

  return errors;
}

function validateField(
  fieldName: string,
  fieldValue: unknown,
  fieldSchema: JsonPropertySchema,
  errors: string[]
): void {
  if (fieldSchema.type) {
    const allowedTypes = Array.isArray(fieldSchema.type)
      ? fieldSchema.type
      : [fieldSchema.type];
    const normalizedAllowedTypes = allowedTypes.filter(isPrimitiveType);

    const isValidType = normalizedAllowedTypes.some((allowedType) =>
      matchType(fieldValue, allowedType)
    );

    if (!isValidType) {
      errors.push(`${fieldName} must be of type ${allowedTypes.join(' or ')}`);
      return;
    }
  }

  if (fieldSchema.const !== undefined && fieldValue !== fieldSchema.const) {
    errors.push(`${fieldName} must be ${String(fieldSchema.const)}`);
    return;
  }

  if (fieldSchema.enum && !fieldSchema.enum.includes(fieldValue)) {
    errors.push(`${fieldName} must be one of ${fieldSchema.enum.join(', ')}`);
    return;
  }

  if (
    typeof fieldValue === 'string' &&
    fieldSchema.minLength !== undefined &&
    fieldValue.trim().length < fieldSchema.minLength
  ) {
    errors.push(
      `${fieldName} must have at least ${fieldSchema.minLength} chars`
    );
    return;
  }

  if (
    typeof fieldValue === 'number' &&
    fieldSchema.minimum !== undefined &&
    fieldValue < fieldSchema.minimum
  ) {
    errors.push(
      `${fieldName} must be greater than or equal to ${fieldSchema.minimum}`
    );
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function matchType(value: unknown, type: PrimitiveType): boolean {
  switch (type) {
    case 'null':
      return value === null;
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number';
    case 'boolean':
      return typeof value === 'boolean';
    default:
      return false;
  }
}

function isPrimitiveType(value: string): value is PrimitiveType {
  return (
    value === 'string' ||
    value === 'number' ||
    value === 'boolean' ||
    value === 'null'
  );
}
