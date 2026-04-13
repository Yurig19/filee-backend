export class IpAddress {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param ip Input parameter for create.
   * @returns The result of create.
   */
  static create(ip: string): IpAddress {
    if (!ip || ip.trim().length === 0) {
      return new IpAddress('unknown');
    }

    const trimmedIp = ip.trim();

    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;

    const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;

    if (!ipv4Regex.test(trimmedIp) && !ipv6Regex.test(trimmedIp)) {
      if (trimmedIp === 'localhost' || trimmedIp.startsWith('::')) {
        return new IpAddress(trimmedIp);
      }

      return new IpAddress('unknown');
    }

    return new IpAddress(trimmedIp);
  }

  get value(): string {
    return this._value;
  }

  /**
   * Executes isLocalhost.
   * @returns The result of isLocalhost.
   */
  isLocalhost(): boolean {
    return (
      this._value === 'localhost' ||
      this._value === '127.0.0.1' ||
      this._value === '::1' ||
      this._value === '::ffff:127.0.0.1'
    );
  }

  /**
   * Executes isPrivate.
   * @returns The result of isPrivate.
   */
  isPrivate(): boolean {
    if (this._value.startsWith('10.')) return true;
    if (this._value.startsWith('192.168.')) return true;
    if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(this._value)) return true;
    return false;
  }

  /**
   * Executes isUnknown.
   * @returns The result of isUnknown.
   */
  isUnknown(): boolean {
    return this._value === 'unknown';
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: IpAddress): boolean {
    return this._value === other._value;
  }
}
