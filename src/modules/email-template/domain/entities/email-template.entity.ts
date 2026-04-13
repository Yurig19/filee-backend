import { BadRequestException } from '@nestjs/common';
import { TemplateCategoryEnum } from '../enums/email-template-category.enum';
import { TemplateSubject } from '../object-value/template-subject.vo';
import { TemplateVariables } from '../object-value/template-variables.vo';

export class EmailTemplateEntity {
  private constructor(
    public readonly id: string,
    private _name: string,
    private _subject: TemplateSubject,
    private _bodyHtml: string,
    private _bodyText: string | null,
    private _variables: TemplateVariables,
    private _category: TemplateCategoryEnum | null,
    private _description: string | null,
    private _isActive: boolean,
    private _version: number,
    public readonly createdAt: Date,
    public updatedAt: Date
  ) {}

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  static create(data: {
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText?: string;
    variables?: string[];
    category?: string;
    description?: string;
    isActive?: boolean;
  }): EmailTemplateEntity {
    if (!data.name || data.name.trim().length === 0) {
      throw new BadRequestException('Template name cannot be empty');
    }

    if (data.name.length > 100) {
      throw new BadRequestException(
        'Template name cannot exceed 100 characters'
      );
    }

    if (!data.bodyHtml || data.bodyHtml.trim().length === 0) {
      throw new BadRequestException('Template body HTML cannot be empty');
    }

    if (/\s/.test(data.name)) {
      throw new BadRequestException(
        'Template name cannot contain spaces. Use hyphens or underscores'
      );
    }

    const nameRegex = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
    if (!nameRegex.test(data.name)) {
      throw new BadRequestException(
        'Template name must be in kebab-case or snake_case (e.g., welcome-email or welcome_email)'
      );
    }

    const templateSubject = TemplateSubject.create(data.subject);
    const templateVariables = TemplateVariables.create(data.variables || []);
    const category = data.category
      ? EmailTemplateEntity.parseCategory(data.category)
      : null;

    if (data.description && data.description.length > 255) {
      throw new BadRequestException('Description cannot exceed 255 characters');
    }

    return new EmailTemplateEntity(
      crypto.randomUUID(),
      data.name.trim().toLowerCase(),
      templateSubject,
      data.bodyHtml.trim(),
      data.bodyText ? data.bodyText.trim() : null,
      templateVariables,
      category,
      data.description ? data.description.trim() : null,
      data.isActive ?? true,
      1,
      new Date(),
      new Date()
    );
  }

  /**
   * Executes reconstitute.
   * @param data Input parameter for reconstitute.
   * @returns The result of reconstitute.
   */
  static reconstitute(data: {
    id: string;
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText: string | null;
    variables: string[];
    category: string | null;
    description: string | null;
    isActive: boolean;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }): EmailTemplateEntity {
    const templateSubject = TemplateSubject.create(data.subject);
    const templateVariables = TemplateVariables.create(data.variables);
    const category = data.category
      ? EmailTemplateEntity.parseCategory(data.category)
      : null;

    return new EmailTemplateEntity(
      data.id,
      data.name,
      templateSubject,
      data.bodyHtml,
      data.bodyText,
      templateVariables,
      category,
      data.description,
      data.isActive,
      data.version,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Executes parseCategory.
   * @param category Input parameter for parseCategory.
   * @returns The result of parseCategory.
   */
  private static parseCategory(category: string): TemplateCategoryEnum {
    const upperCategory = category ? category.toUpperCase() : '';

    if (
      Object.values(TemplateCategoryEnum).includes(
        upperCategory as TemplateCategoryEnum
      )
    ) {
      return upperCategory as TemplateCategoryEnum;
    }

    return TemplateCategoryEnum.GENERAL;
  }

  /**
   * Executes updateContent.
   * @param bodyHtml Input parameter for updateContent.
   * @param bodyText Input parameter for updateContent.
   * @returns The result of updateContent.
   */
  updateContent(bodyHtml: string, bodyText?: string): void {
    if (!bodyHtml || bodyHtml.trim().length === 0) {
      throw new BadRequestException('Template body HTML cannot be empty');
    }

    this._bodyHtml = bodyHtml.trim();
    this._bodyText = bodyText ? bodyText.trim() : null;
    this._version += 1;
    this.updatedAt = new Date();
  }

  /**
   * Executes updateSubject.
   * @param subject Input parameter for updateSubject.
   * @returns The result of updateSubject.
   */
  updateSubject(subject: string): void {
    this._subject = TemplateSubject.create(subject);
    this._version += 1;
    this.updatedAt = new Date();
  }

  /**
   * Executes updateVariables.
   * @param variables Input parameter for updateVariables.
   * @returns The result of updateVariables.
   */
  updateVariables(variables: string[]): void {
    this._variables = TemplateVariables.create(variables);
    this.updatedAt = new Date();
  }

  /**
   * Executes activate.
   * @returns The result of activate.
   */
  activate(): void {
    if (this._isActive) {
      throw new BadRequestException('Template is already active');
    }
    this._isActive = true;
    this.updatedAt = new Date();
  }

  /**
   * Executes deactivate.
   * @returns The result of deactivate.
   */
  deactivate(): void {
    if (!this._isActive) {
      throw new BadRequestException('Template is already inactive');
    }
    this._isActive = false;
    this.updatedAt = new Date();
  }

  /**
   * Executes hasAllRequiredVariables.
   * @param providedVariables Input parameter for hasAllRequiredVariables.
   * @returns The result of hasAllRequiredVariables.
   */
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  hasAllRequiredVariables(providedVariables: Record<string, any>): boolean {
    const requiredVars = this._variables.list;
    const providedKeys = Object.keys(providedVariables);

    return requiredVars.every((varName) => providedKeys.includes(varName));
  }

  /**
   * Executes render.
   * @param variables Input parameter for render.
   * @returns The result of render.
   */
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  render(variables: Record<string, any>): {
    subject: string;
    bodyHtml: string;
    bodyText: string | null;
  } {
    if (!this.hasAllRequiredVariables(variables)) {
      const missing = this._variables.list.filter((v) => !(v in variables));
      throw new BadRequestException(
        `Missing required variables: ${missing.join(', ')}`
      );
    }

    let renderedSubject = this._subject.value;
    let renderedHtml = this._bodyHtml;
    let renderedText = this._bodyText;

    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      renderedSubject = renderedSubject.replace(regex, String(value));
      renderedHtml = renderedHtml.replace(regex, String(value));
      if (renderedText) {
        renderedText = renderedText.replace(regex, String(value));
      }
    }

    return {
      subject: renderedSubject,
      bodyHtml: renderedHtml,
      bodyText: renderedText,
    };
  }

  /**
   * Executes isActive.
   * @returns The result of isActive.
   */
  isActive(): boolean {
    return this._isActive;
  }

  /**
   * Executes isInactive.
   * @returns The result of isInactive.
   */
  isInactive(): boolean {
    return !this._isActive;
  }

  /**
   * Executes hasVariables.
   * @returns The result of hasVariables.
   */
  hasVariables(): boolean {
    return this._variables.list.length > 0;
  }

  /**
   * Executes hasCategory.
   * @returns The result of hasCategory.
   */
  hasCategory(): boolean {
    return this._category !== null;
  }

  get name(): string {
    return this._name;
  }

  get subject(): string {
    return this._subject.value;
  }

  get bodyHtml(): string {
    return this._bodyHtml;
  }

  get bodyText(): string | null {
    return this._bodyText;
  }

  get variables(): string[] {
    return this._variables.list;
  }

  get category(): TemplateCategoryEnum | null {
    return this._category;
  }

  get description(): string | null {
    return this._description;
  }

  get version(): number {
    return this._version;
  }
}
