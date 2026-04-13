import { BadRequestException } from '@nestjs/common';

export class TemplateSubject {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param subject Input parameter for create.
   * @returns The result of create.
   */
  static create(subject: string): TemplateSubject {
    if (!subject || subject.trim().length === 0) {
      throw new BadRequestException('Template subject cannot be empty');
    }

    const trimmedSubject = subject.trim();

    if (trimmedSubject.length > 200) {
      throw new BadRequestException(
        'Template subject cannot exceed 200 characters'
      );
    }

    if (trimmedSubject.length === 0) {
      throw new BadRequestException(
        'Template subject cannot be only whitespace'
      );
    }

    return new TemplateSubject(trimmedSubject);
  }

  get value(): string {
    return this._value;
  }

  get variables(): string[] {
    const regex = /{{(\w+)}}/g;
    const matches = [...this._value.matchAll(regex)];
    return matches.map((match) => match[1]);
  }

  /**
   * Executes hasVariables.
   * @returns The result of hasVariables.
   */
  hasVariables(): boolean {
    return this.variables.length > 0;
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: TemplateSubject): boolean {
    return this._value === other._value;
  }
}
