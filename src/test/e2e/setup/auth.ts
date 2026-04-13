import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

/**
 * Executes loginAndGetToken.
 * @param app Input parameter for loginAndGetToken.
 * @param email Input parameter for loginAndGetToken.
 * @param password Input parameter for loginAndGetToken.
 * @returns The result of loginAndGetToken.
 */
export const loginAndGetToken = async (
  app: INestApplication,
  email: string,
  password: string
): Promise<string> => {
  const response = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password });

  return response.body.accessToken;
};
