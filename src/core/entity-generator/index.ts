#!/usr/bin/env ts-node

import * as fs from 'node:fs';
import * as path from 'node:path';

type EnumMap = Record<string, string[]>;

type FieldMeta = {
  name: string;
  prismaType: string;
  optional: boolean;
  isId: boolean;
  isCreatedAt: boolean;
  isUpdatedAt: boolean;
  isDeletedAt: boolean;
  isRelation: boolean;
  isList: boolean;
  isEnum: boolean;
};

const TEMPLATES_DIR = path.join(__dirname, 'templates');

const SCALAR_TYPES = new Set([
  'String',
  'Int',
  'Float',
  'Boolean',
  'DateTime',
  'Json',
  'Decimal',
  'Bytes',
  'BigInt',
]);

function readFileSafe(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  return fs.readFileSync(filePath, 'utf8');
}

function writeFileSafe(
  filePath: string,
  content: string,
  silent = false
): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  if (!silent) {
    console.log(`  created: ${filePath}`);
  }
}

function readSchema(rootDir = process.cwd()): string {
  const schemaPath = path.join(rootDir, 'prisma', 'schema.prisma');
  return readFileSafe(schemaPath);
}

function pascalCase(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function camelCase(value: string): string {
  if (!value) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function kebabCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

function pluralize(word: string): string {
  if (word.endsWith('ies')) return word;
  if (word.endsWith('s')) return word;
  if (word.endsWith('y')) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

function toConstCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toUpperCase();
}

function extractEnums(schema: string): EnumMap {
  const result: EnumMap = {};
  const regex = /enum\s+(\w+)\s+{([\s\S]*?)}/g;

  let match = regex.exec(schema);
  while (match) {
    const enumName = match[1];
    const values = match[2]
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('//'))
      .map((line) => line.replace(/[,\s].*$/, '').trim())
      .filter((line) => line.length > 0);

    result[enumName] = values;
    match = regex.exec(schema);
  }

  return result;
}

function extractModelBlock(schema: string, modelName: string): string {
  const regex = new RegExp(`model\\s+${modelName}\\s+{([\\s\\S]*?)}`, 'm');
  const match = schema.match(regex);

  if (!match) {
    throw new Error(`Model ${modelName} not found in prisma/schema.prisma`);
  }

  return match[1];
}

function parseFields(modelBlock: string, enums: EnumMap): FieldMeta[] {
  const lines = modelBlock
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !line.startsWith('//'))
    .filter((line) => !line.startsWith('@@'))
    .filter((line) => !line.startsWith('@@'));

  return lines
    .map((line) => {
      const parts = line.split(/\s+/);
      const name = parts[0];
      const rawType = parts[1] || 'String';

      if (!name || !rawType || name.startsWith('@')) {
        return null;
      }

      const optional = rawType.endsWith('?');
      const isList = rawType.endsWith('[]');
      const cleanType = rawType.replace('?', '').replace('[]', '');
      const isEnum = enums[cleanType] !== undefined;
      const isRelation =
        line.includes('@relation') ||
        (!SCALAR_TYPES.has(cleanType) && !isEnum && !isList);

      const field: FieldMeta = {
        name,
        prismaType: cleanType,
        optional,
        isId: line.includes('@id') || name === 'id' || name === 'uuid',
        isCreatedAt: name === 'createdAt',
        isUpdatedAt: line.includes('@updatedAt') || name === 'updatedAt',
        isDeletedAt: name === 'deletedAt',
        isRelation,
        isList,
        isEnum,
      };

      return field;
    })
    .filter((field): field is FieldMeta => field !== null);
}

function mapTsType(field: FieldMeta): string {
  if (field.isEnum) return field.prismaType;

  switch (field.prismaType) {
    case 'String':
      return 'string';
    case 'Int':
    case 'Float':
    case 'Decimal':
      return 'number';
    case 'Boolean':
      return 'boolean';
    case 'DateTime':
      return 'Date';
    case 'Json':
      return 'Record<string, unknown>';
    case 'Bytes':
      return 'Buffer';
    case 'BigInt':
      return 'bigint';
    default:
      return 'string';
  }
}

function mapJsType(tsType: string): string {
  if (tsType === 'number') return 'Number';
  if (tsType === 'boolean') return 'Boolean';
  if (tsType === 'Date') return 'Date';
  if (tsType === 'Record<string, unknown>') return 'Object';
  return 'String';
}

function isWritableField(field: FieldMeta): boolean {
  if (field.isRelation || field.isList) return false;
  if (field.isId || field.isCreatedAt || field.isUpdatedAt || field.isDeletedAt)
    return false;
  return true;
}

function isReadableField(field: FieldMeta): boolean {
  if (field.isRelation || field.isList) return false;
  return true;
}

function renderTemplate(
  templateName: string,
  vars: Record<string, string>
): string {
  const templatePath = path.join(TEMPLATES_DIR, templateName);
  let content = readFileSafe(templatePath);

  for (const [key, value] of Object.entries(vars)) {
    const rawRegex = new RegExp(`{{{\\s*${key}\\s*}}}`, 'g');
    const escapedRegex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    content = content.replace(rawRegex, value);
    content = content.replace(escapedRegex, value);
  }

  return content;
}

function generateApiParamField(
  field: FieldMeta,
  entityPascal: string,
  required: boolean,
  enums: EnumMap
): string {
  const tsType = mapTsType(field);
  const jsType = field.isEnum ? field.prismaType : mapJsType(tsType);
  const isUuid = field.name.toLowerCase().includes('uuid');

  const exampleByType: Record<string, string> = {
    string: "'example'",
    number: '1',
    boolean: 'false',
    Date: "'2026-01-01T00:00:00.000Z'",
    'Record<string, unknown>': '{}',
    Buffer: "'base64'",
    bigint: '1n',
  };

  const enumValues = enums[field.prismaType] || [];
  const enumExample =
    enumValues.length > 0
      ? `${field.prismaType}.${enumValues[0]}`
      : 'undefined';
  const example = field.isEnum
    ? enumExample
    : exampleByType[tsType] || "'example'";

  const enumLine = field.isEnum ? `\n    enumName: '${field.prismaType}',` : '';

  return `  @ApiParamDecorator({
    description: '${field.name} of ${entityPascal}',
    required: ${required ? 'true' : 'false'},
    type: ${jsType},
    example: ${example},${enumLine}
    isUuid: ${isUuid ? 'true' : 'false'},
  })
  ${field.name}${required ? ':' : '?:'} ${tsType};`;
}

function createDtoFields(
  entityPascal: string,
  fields: FieldMeta[],
  enums: EnumMap
): string {
  const writable = fields.filter(isWritableField);
  if (writable.length === 0) return '  // No writable scalar fields found';

  return writable
    .map((field) =>
      generateApiParamField(field, entityPascal, !field.optional, enums)
    )
    .join('\n\n');
}

function readDtoFields(
  entityPascal: string,
  fields: FieldMeta[],
  enums: EnumMap
): string {
  const readable = fields.filter(isReadableField);

  return readable
    .map((field) => generateApiParamField(field, entityPascal, true, enums))
    .join('\n\n');
}

function buildEnumImport(fields: FieldMeta[]): string {
  const enumTypes = Array.from(
    new Set(
      fields.filter((field) => field.isEnum).map((field) => field.prismaType)
    )
  );

  if (enumTypes.length === 0) {
    return '';
  }

  return `import { ${enumTypes.join(', ')} } from 'generated/prisma/client';`;
}

function readDtoMap(prefix: string, fields: FieldMeta[]): string {
  const readable = fields.filter(isReadableField);

  return readable
    .map((field) => `      ${field.name}: ${prefix}.${field.name},`)
    .join('\n');
}

function mockValueForField(field: FieldMeta, position: number): string {
  const tsType = mapTsType(field);
  const lowerName = field.name.toLowerCase();

  if (lowerName.includes('uuid') || field.name === 'id') {
    return `'uuid-${position + 1}'`;
  }

  if (tsType === 'string') {
    if (lowerName.includes('email')) return `'user${position + 1}@example.com'`;
    if (lowerName.includes('name')) return `'Name ${position + 1}'`;
    if (lowerName.includes('type')) return `'sample.type'`;
    return `'value-${position + 1}'`;
  }

  if (tsType === 'number') return String(position + 1);
  if (tsType === 'boolean') return 'false';
  if (tsType === 'Date') return 'now';
  if (tsType === 'Record<string, unknown>') return '{}';
  if (tsType === 'bigint') return '1n';
  if (tsType === 'Buffer') return "Buffer.from('sample')";

  return "'value'";
}

function mockObjectFields(fields: FieldMeta[], indent = '      '): string {
  const readable = fields.filter(isReadableField);

  return readable
    .map(
      (field, position) =>
        `${indent}${field.name}: ${mockValueForField(field, position)},`
    )
    .join('\n');
}

function buildSearchField(fields: FieldMeta[]): string | null {
  if (fields.some((field) => field.name === 'name' && !field.isRelation)) {
    return 'name';
  }

  if (fields.some((field) => field.name === 'uuid' && !field.isRelation)) {
    return 'uuid';
  }

  const firstString = fields.find(
    (field) => !field.isRelation && mapTsType(field) === 'string'
  );

  return firstString ? firstString.name : null;
}

function createContext(
  entityArg: string,
  fields: FieldMeta[],
  enums: EnumMap
): Record<string, string> {
  const entityPascal = pascalCase(entityArg);
  const entityCamel = camelCase(entityArg);
  const entityKebab = kebabCase(entityArg);
  const pluralCamel = pluralize(entityCamel);
  const pluralPascal = pascalCase(pluralCamel);
  const pluralKebab = kebabCase(pluralCamel);
  const moduleSegment = pluralKebab;
  const entityConst = toConstCase(entityArg);
  const hasDeletedAt = fields.some((field) => field.isDeletedAt);
  const hasCreatedAt = fields.some((field) => field.name === 'createdAt');
  const searchField = buildSearchField(fields);

  const defaultWhere = hasDeletedAt ? '      deletedAt: null,' : '';

  const searchWhereBlock = searchField
    ? `    if (query.search && query.search.trim().length > 0) {
      where.${searchField} = {
        contains: query.search,
        mode: 'insensitive',
      };
    }`
    : '';

  const softDeleteContract = hasDeletedAt
    ? '\n  softDelete(uuid: string): Promise<void>;'
    : '';

  const softDeleteImpl = hasDeletedAt
    ? `
  async softDelete(uuid: string): Promise<void> {
    await prisma.${entityCamel}.update({
      where: { uuid },
      data: { deletedAt: new Date() },
    });
  }
`
    : '';

  const deleteExecution = hasDeletedAt
    ? `    await this.${entityCamel}Repository.softDelete(command.uuid);`
    : `    await this.${entityCamel}Repository.delete(command.uuid);`;

  const countWhereSuffix = hasDeletedAt ? ', deletedAt: null' : '';

  const orderByBlock = hasCreatedAt
    ? "        orderBy: { createdAt: 'desc' },"
    : '';
  const listExpectedWhere = hasDeletedAt ? '        deletedAt: null,' : '';
  const deleteMethod = hasDeletedAt ? 'softDelete' : 'delete';

  return {
    entityPascal,
    entityCamel,
    entityKebab,
    pluralPascal,
    pluralKebab,
    moduleSegment,
    entityConst,
    enumImport: buildEnumImport(fields),
    fieldsCreate: createDtoFields(entityPascal, fields, enums),
    fieldsRead: readDtoFields(entityPascal, fields, enums),
    readDtoMapFromCreated: readDtoMap('created', fields),
    readDtoMapFromUpdated: readDtoMap('updated', fields),
    readDtoMapFromFound: readDtoMap('found', fields),
    readDtoMapFromItem: readDtoMap('item', fields),
    createdMockFields: mockObjectFields(fields),
    updatedMockFields: mockObjectFields(fields),
    foundMockFields: mockObjectFields(fields),
    listItemMockFields: mockObjectFields(fields, '          '),
    createdExpectFields: readDtoMap('created', fields),
    updatedExpectFields: readDtoMap('updated', fields),
    foundExpectFields: readDtoMap('found', fields),
    defaultWhere,
    searchWhereBlock,
    listExpectedWhere,
    softDeleteContract,
    softDeleteImpl,
    deleteExecution,
    deleteMethod,
    countWhereSuffix,
    orderByBlock,
  };
}

function buildFiles(
  context: Record<string, string>,
  rootDir = process.cwd()
): Array<{ path: string; content: string }> {
  const moduleRoot = path.join(
    rootDir,
    'src',
    'modules',
    context.moduleSegment
  );

  return [
    {
      path: path.join(
        moduleRoot,
        'application',
        'dtos',
        `create-${context.entityKebab}.dto.ts`
      ),
      content: renderTemplate('application/dtos/create-dto.hbs', {
        ...context,
        fields: context.fieldsCreate,
      }),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'dtos',
        `update-${context.entityKebab}.dto.ts`
      ),
      content: renderTemplate('application/dtos/update-dto.hbs', context),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'dtos',
        `read-${context.entityKebab}.dto.ts`
      ),
      content: renderTemplate('application/dtos/read-dto.hbs', {
        ...context,
        fields: context.fieldsRead,
      }),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'dtos',
        `list-${context.entityKebab}.dto.ts`
      ),
      content: renderTemplate('application/dtos/list-dto.hbs', context),
    },
    {
      path: path.join(moduleRoot, 'domain', 'constants', 'injection-token.ts'),
      content: renderTemplate('domain/constants/injection-token.hbs', context),
    },
    {
      path: path.join(
        moduleRoot,
        'domain',
        'interfaces',
        `${context.entityKebab}-repository.interface.ts`
      ),
      content: renderTemplate(
        'domain/interfaces/repository-interface.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'infrastructure',
        'repositories',
        `${context.entityKebab}.repository.ts`
      ),
      content: renderTemplate(
        'infrastructure/repositories/repository-impl.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'create',
        `create-${context.entityKebab}.command.ts`
      ),
      content: renderTemplate(
        'application/commands/create/command.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'update',
        `update-${context.entityKebab}.command.ts`
      ),
      content: renderTemplate(
        'application/commands/update/command.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'delete',
        `delete-${context.entityKebab}.command.ts`
      ),
      content: renderTemplate(
        'application/commands/delete/command.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'create',
        `create-${context.entityKebab}.handler.ts`
      ),
      content: renderTemplate(
        'application/commands/create/handler.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'create',
        `create-${context.entityKebab}.handler.spec.ts`
      ),
      content: renderTemplate(
        'application/commands/create/handler.spec.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'update',
        `update-${context.entityKebab}.handler.ts`
      ),
      content: renderTemplate(
        'application/commands/update/handler.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'update',
        `update-${context.entityKebab}.handler.spec.ts`
      ),
      content: renderTemplate(
        'application/commands/update/handler.spec.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'delete',
        `delete-${context.entityKebab}.handler.ts`
      ),
      content: renderTemplate(
        'application/commands/delete/handler.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'commands',
        'delete',
        `delete-${context.entityKebab}.handler.spec.ts`
      ),
      content: renderTemplate(
        'application/commands/delete/handler.spec.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'get-by-uuid',
        `${context.entityKebab}-by-uuid.query.ts`
      ),
      content: renderTemplate(
        'application/queries/get-by-uuid/query.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'list',
        `list-${context.entityKebab}.query.ts`
      ),
      content: renderTemplate('application/queries/list/query.hbs', context),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'get-by-uuid',
        `${context.entityKebab}-by-uuid.handler.ts`
      ),
      content: renderTemplate(
        'application/queries/get-by-uuid/handler.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'get-by-uuid',
        `${context.entityKebab}-by-uuid.handler.spec.ts`
      ),
      content: renderTemplate(
        'application/queries/get-by-uuid/handler.spec.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'list',
        `list-${context.entityKebab}.handler.ts`
      ),
      content: renderTemplate('application/queries/list/handler.hbs', context),
    },
    {
      path: path.join(
        moduleRoot,
        'application',
        'queries',
        'list',
        `list-${context.entityKebab}.handler.spec.ts`
      ),
      content: renderTemplate(
        'application/queries/list/handler.spec.hbs',
        context
      ),
    },
    {
      path: path.join(
        moduleRoot,
        'http',
        `${context.moduleSegment}.controller.ts`
      ),
      content: renderTemplate('http/controller.hbs', context),
    },
    {
      path: path.join(moduleRoot, `${context.moduleSegment}.module.ts`),
      content: renderTemplate('module/module.hbs', context),
    },
  ];
}

export function generateEntityModule(
  entityArg: string,
  options?: { rootDir?: string; silent?: boolean }
): { modulePath: string; files: string[] } {
  const rootDir = options?.rootDir ? options.rootDir : process.cwd();
  const silent = options && options.silent === true;

  if (!entityArg) {
    throw new Error('Usage: pnpm generate:entity User');
  }

  const schema = readSchema(rootDir);
  const enums = extractEnums(schema);
  const modelBlock = extractModelBlock(schema, entityArg);
  const fields = parseFields(modelBlock, enums);

  if (fields.length === 0) {
    throw new Error(`No fields found for model ${entityArg}`);
  }

  const context = createContext(entityArg, fields, enums);
  const files = buildFiles(context, rootDir);

  if (!silent) {
    console.log(
      `Generating module ${context.moduleSegment} from model ${entityArg}`
    );
  }

  for (const file of files) {
    writeFileSafe(file.path, `${file.content.trim()}\n`, silent);
  }

  if (!silent) {
    console.log(`✔ Generated at src/modules/${context.moduleSegment}`);
  }

  return {
    modulePath: path.join(rootDir, 'src', 'modules', context.moduleSegment),
    files: files.map((file) => file.path),
  };
}

function main(): void {
  const entityArg = process.argv[2];

  if (!entityArg) {
    console.error('Usage: pnpm generate:entity User');
    process.exit(1);
  }

  generateEntityModule(entityArg);
}

if (require.main === module) {
  main();
}
