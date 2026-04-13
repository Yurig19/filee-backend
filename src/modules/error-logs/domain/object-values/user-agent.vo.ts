export class UserAgent {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param userAgent Input parameter for create.
   * @returns The result of create.
   */
  static create(userAgent: string): UserAgent {
    if (!userAgent || userAgent.trim().length === 0) {
      return new UserAgent('unknown');
    }

    return new UserAgent(userAgent.trim());
  }

  get value(): string {
    return this._value;
  }

  get browser(): string {
    if (this._value === 'unknown') return 'unknown';

    if (this._value.includes('Chrome')) return 'Chrome';
    if (this._value.includes('Firefox')) return 'Firefox';
    if (this._value.includes('Safari') && !this._value.includes('Chrome'))
      return 'Safari';
    if (this._value.includes('Edge')) return 'Edge';
    if (this._value.includes('Opera')) return 'Opera';
    if (this._value.includes('MSIE') || this._value.includes('Trident'))
      return 'Internet Explorer';

    return 'Other';
  }

  get platform(): string {
    if (this._value === 'unknown') return 'unknown';

    if (this._value.includes('Windows')) return 'Windows';
    if (this._value.includes('Mac')) return 'MacOS';
    if (this._value.includes('Linux')) return 'Linux';
    if (this._value.includes('Android')) return 'Android';
    if (this._value.includes('iOS') || this._value.includes('iPhone'))
      return 'iOS';

    return 'Other';
  }

  /**
   * Executes isMobile.
   * @returns The result of isMobile.
   */
  isMobile(): boolean {
    return (
      this._value.includes('Mobile') ||
      this._value.includes('Android') ||
      this._value.includes('iPhone')
    );
  }

  /**
   * Executes isBot.
   * @returns The result of isBot.
   */
  isBot(): boolean {
    const botPatterns = ['bot', 'crawler', 'spider', 'scraper'];
    const lowerValue = this._value.toLowerCase();
    return botPatterns.some((pattern) => lowerValue.includes(pattern));
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: UserAgent): boolean {
    return this._value === other._value;
  }
}
