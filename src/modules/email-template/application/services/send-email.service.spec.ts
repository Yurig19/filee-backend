import {
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SendEmailService } from './send-email.service';

const mockTransporter = {
  verify: jest.fn().mockResolvedValue(undefined),
  sendMail: jest.fn(),
};

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => mockTransporter),
}));

describe('SendEmailService', () => {
  const configService = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        SMTP_HOST: 'localhost',
        SMTP_PORT: '1025',
        SMTP_SECURE: 'false',
        SMTP_USER: 'user',
        SMTP_PASS: 'pass',
        MAIL_FROM: 'noreply@test.local',
      };

      return values[key];
    }),
  } as unknown as ConfigService;

  const repository = {
    findUniqueByName: jest.fn(),
  };

  let service: SendEmailService;

  beforeEach(() => {
    jest.clearAllMocks();
    (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);
    mockTransporter.verify.mockResolvedValue(undefined);
    service = new SendEmailService(
      configService as ConfigService<never>,
      repository as never
    );
  });

  it('should throw ServiceUnavailableException when SMTP connection is refused', async () => {
    mockTransporter.sendMail.mockRejectedValue(
      Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' })
    );

    await expect(
      service.sendEmail('john@test.local', 'Hello', '<p>Hello</p>')
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('should throw InternalServerErrorException on unexpected mail errors', async () => {
    mockTransporter.sendMail.mockRejectedValue(new Error('unexpected failure'));

    await expect(
      service.sendEmail('john@test.local', 'Hello', '<p>Hello</p>')
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('should throw NotFoundException when the template does not exist', async () => {
    repository.findUniqueByName.mockResolvedValue(null);

    await expect(
      service.sendTemplateEmail('john@test.local', 'welcome', {})
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
