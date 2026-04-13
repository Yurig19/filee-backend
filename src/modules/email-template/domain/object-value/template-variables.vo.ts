import { BadRequestException } from '@nestjs/common';

export class TemplateVariables {
  private constructor(private readonly _list: string[]) {}

  /**
   * Executes create.
   * @param variables Input parameter for create.
   * @returns The result of create.
   */
  static create(variables: string[]): TemplateVariables {
    if (!Array.isArray(variables)) {
      throw new BadRequestException('Variables must be an array');
    }

    const uniqueVariables = [...new Set(variables)];

    for (const variable of uniqueVariables) {
      if (typeof variable !== 'string') {
        throw new BadRequestException('All variables must be strings');
      }

      if (variable.trim().length === 0) {
        throw new BadRequestException('Variable name cannot be empty');
      }

      const varRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
      if (!varRegex.test(variable)) {
        throw new BadRequestException(
          `Invalid variable name: ${variable}. Must start with letter or underscore and contain only letters, numbers, and underscores`
        );
      }
    }

    return new TemplateVariables(uniqueVariables);
  }

  get list(): string[] {
    return [...this._list];
  }

  get count(): number {
    return this._list.length;
  }

  /**
   * Executes has.
   * @param variableName Input parameter for has.
   * @returns The result of has.
   */
  has(variableName: string): boolean {
    return this._list.includes(variableName);
  }

  /**
   * Executes isEmpty.
   * @returns The result of isEmpty.
   */
  isEmpty(): boolean {
    return this._list.length === 0;
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: TemplateVariables): boolean {
    if (this._list.length !== other._list.length) {
      return false;
    }
    return this._list.every((v) => other._list.includes(v));
  }

  /**
   * Executes toString.
   * @returns The result of toString.
   */
  toString(): string {
    return this._list.join(', ');
  }
}
