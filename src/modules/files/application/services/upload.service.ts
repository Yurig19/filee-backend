import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { EnvSchema } from '@/core/config/env/env.schema';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Defines the StorageDriver type.
 */
type StorageDriver = 'local' | 's3';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3Client: S3Client;
  private readonly storageDriver: StorageDriver;
  private readonly uploadPath: string;
  private readonly baseUrl: string;

  private awsEndpoint = this.configService.get<string>('AWS_ENDPOINT');
  private accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID');
  private secretAccessKey = this.configService.get<string>(
    'AWS_SECRET_ACCESS_KEY'
  );
  private region = this.configService.get<string>('AWS_REGION') || 'us-east-1';
  private bucketName = this.configService.get<string>('AWS_S3_BUCKET');

  constructor(private readonly configService: ConfigService<EnvSchema>) {
    this.storageDriver = this.configService.get<StorageDriver>(
      'STORAGE_DRIVER',
      'local'
    );
    this.uploadPath = this.configService.get<string>('UPLOAD_PATH', 'uploads');
    this.baseUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:8080'
    );

    if (this.storageDriver === 's3') {
      this.s3Client = new S3Client({
        region: this.region,
        endpoint: this.awsEndpoint,
        credentials: {
          accessKeyId: this.accessKeyId ?? '',
          secretAccessKey: this.secretAccessKey ?? '',
        },
      });
    }

    this.ensureUploadDirectory();
  }

  /**
   * Executes ensureUploadDirectory.
   * @returns The result of ensureUploadDirectory.
   */
  private async ensureUploadDirectory() {
    if (this.storageDriver === 'local') {
      try {
        await fs.mkdir(join(process.cwd(), this.uploadPath, 'public'), {
          recursive: true,
        });
        await fs.mkdir(join(process.cwd(), this.uploadPath, 'private'), {
          recursive: true,
        });
      } catch (error) {
        this.logger.error(
          `Error creating upload directories: ${error.message}`
        );
      }
    }
  }

  /**
   * Executes sanitizeFileName.
   * @param name Input parameter for sanitizeFileName.
   * @returns The result of sanitizeFileName.
   */
  private sanitizeFileName(name: string): string {
    return name.replace(/[^\w.-]+/g, '_');
  }

  /**
   * Executes uploadFile.
   * @param file Input parameter for uploadFile.
   * @param isPrivate Input parameter for uploadFile.
   * @returns The result of uploadFile.
   */
  async uploadFile(file: Express.Multer.File, isPrivate = false) {
    if (!file) {
      throw new BadRequestException('No file was uploaded.');
    }

    if (this.storageDriver === 's3') {
      return this.uploadFileToS3(file, isPrivate);
    }

    return this.uploadFileLocally(file, isPrivate);
  }

  /**
   * Executes uploadFileToS3.
   * @param file Input parameter for uploadFileToS3.
   * @param isPrivate Input parameter for uploadFileToS3.
   * @returns The result of uploadFileToS3.
   */
  private async uploadFileToS3(file: Express.Multer.File, isPrivate: boolean) {
    try {
      const sanitizedFileName = this.sanitizeFileName(file.originalname);
      const fileKey = isPrivate
        ? `private/${Date.now()}-${sanitizedFileName}`
        : `public/${Date.now()}-${sanitizedFileName}`;

      const uploadParams = {
        Bucket: this.bucketName,
        Key: fileKey,
        Body: file.buffer,
        ContentType: file.mimetype,
      };

      await this.s3Client.send(new PutObjectCommand(uploadParams));

      this.logger.log(`File uploaded to S3: ${fileKey}`);

      if (isPrivate) {
        const signedUrl = await this.generateSignedUrl(fileKey);
        return {
          fileKey,
          fileUrl: signedUrl,
          isPrivate: true,
          expiresIn: 3600,
        };
      }

      const filePublicUrl = `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${fileKey}`;

      return {
        fileKey,
        fileUrl: filePublicUrl,
        isPrivate: false,
      };
    } catch (error) {
      this.logger.error(
        `Error uploading file to S3: ${error.message}`,
        error.stack
      );
      if (error.name === 'CredentialsError' || error.name === 'AccessDenied') {
        throw new InternalServerErrorException(
          'S3 access credentials failure.'
        );
      }
      throw new InternalServerErrorException('Error uploading file to S3.');
    }
  }

  /**
   * Executes uploadFileLocally.
   * @param file Input parameter for uploadFileLocally.
   * @param isPrivate Input parameter for uploadFileLocally.
   * @returns The result of uploadFileLocally.
   */
  private async uploadFileLocally(
    file: Express.Multer.File,
    isPrivate: boolean
  ) {
    try {
      const sanitizedFileName = this.sanitizeFileName(file.originalname);
      const folder = isPrivate ? 'private' : 'public';
      const fileName = `${Date.now()}-${sanitizedFileName}`;
      const fileKey = `${folder}/${fileName}`;
      const filePath = join(process.cwd(), this.uploadPath, fileKey);

      await fs.writeFile(filePath, file.buffer);

      this.logger.log(`File uploaded locally: ${fileKey}`);

      if (!isPrivate) {
        return {
          fileKey,
          fileUrl: `${this.baseUrl}/uploads/${fileKey}`,
          isPrivate: false,
        };
      }

      return {
        fileKey,
        fileUrl: null,
        isPrivate: true,
        message: 'Use the download endpoint to access this private file.',
      };
    } catch (error) {
      this.logger.error(
        `Error uploading file locally: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException('Error uploading file locally.');
    }
  }

  /**
   * Executes uploadFiles.
   * @param files Input parameter for uploadFiles.
   * @param isPrivate Input parameter for uploadFiles.
   * @returns The result of uploadFiles.
   */
  async uploadFiles(files: Express.Multer.File[], isPrivate = false) {
    try {
      if (!files || files.length === 0) {
        throw new BadRequestException('No files were uploaded.');
      }

      const uploadPromises = files.map((file) =>
        this.uploadFile(file, isPrivate)
      );
      return await Promise.all(uploadPromises);
    } catch (error) {
      this.logger.error(
        `Error during multiple file upload: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException('Error uploading multiple files.');
    }
  }

  /**
   * Gera uma URL assinada temporária para acessar arquivo privado no S3
   * @param fileKey Chave do arquivo no S3
   * @param expiresIn Tempo de expiração em segundos (padrão: 3600 = 1 hora)
   */
  async generateSignedUrl(fileKey: string, expiresIn = 3600): Promise<string> {
    if (this.storageDriver === 'local') {
      throw new BadRequestException(
        'Signed URLs are not supported for local storage. Use the download endpoint instead.'
      );
    }

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: fileKey,
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn,
      });

      this.logger.log(
        `Generated signed URL for: ${fileKey} (expires in ${expiresIn}s)`
      );

      return signedUrl;
    } catch (error) {
      this.logger.error(
        `Error generating signed URL: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Error generating temporary download URL.'
      );
    }
  }

  /**
   * Obtém informações de um arquivo e gera URL de acesso
   * @param fileKey Chave do arquivo
   * @param generateNewSignedUrl Se true, gera nova URL assinada (apenas S3)
   */
  async getFileUrl(fileKey: string, generateNewSignedUrl = false) {
    if (!fileKey) {
      throw new BadRequestException('File key must be provided.');
    }

    const isPrivate = fileKey.startsWith('private/');

    if (this.storageDriver === 's3') {
      if (isPrivate || generateNewSignedUrl) {
        const signedUrl = await this.generateSignedUrl(fileKey);
        return {
          fileKey,
          fileUrl: signedUrl,
          isPrivate,
          expiresIn: 3600,
        };
      }

      const publicUrl = `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${fileKey}`;
      return {
        fileKey,
        fileUrl: publicUrl,
        isPrivate: false,
      };
    }

    if (isPrivate) {
      return {
        fileKey,
        fileUrl: null,
        isPrivate: true,
        message: 'Use the download endpoint to access this private file.',
      };
    }

    return {
      fileKey,
      fileUrl: `${this.baseUrl}/uploads/${fileKey}`,
      isPrivate: false,
    };
  }

  /**
   * Executes deleteFile.
   * @param fileKey Input parameter for deleteFile.
   * @returns The result of deleteFile.
   */
  async deleteFile(fileKey: string) {
    if (!fileKey) {
      throw new BadRequestException('File key must be provided.');
    }

    if (this.storageDriver === 's3') {
      return this.deleteFileFromS3(fileKey);
    }

    return this.deleteFileLocally(fileKey);
  }

  /**
   * Executes deleteFileFromS3.
   * @param fileKey Input parameter for deleteFileFromS3.
   * @returns The result of deleteFileFromS3.
   */
  private async deleteFileFromS3(fileKey: string) {
    try {
      const deleteParams = {
        Bucket: this.bucketName,
        Key: fileKey,
      };

      await this.s3Client.send(new DeleteObjectCommand(deleteParams));

      this.logger.log(`File deleted successfully from S3: ${fileKey}`);

      return {
        message: 'File deleted successfully.',
        fileKey,
      };
    } catch (error) {
      this.logger.error(
        `Error deleting file from S3: ${error.message}`,
        error.stack
      );

      if (error.name === 'NoSuchKey') {
        throw new NotFoundException('The specified file does not exist.');
      }

      if (error.name === 'CredentialsError' || error.name === 'AccessDenied') {
        throw new InternalServerErrorException(
          'S3 access credentials failure.'
        );
      }

      throw new InternalServerErrorException('Error deleting file from S3.');
    }
  }

  /**
   * Executes deleteFileLocally.
   * @param fileKey Input parameter for deleteFileLocally.
   * @returns The result of deleteFileLocally.
   */
  private async deleteFileLocally(fileKey: string) {
    try {
      const filePath = join(process.cwd(), this.uploadPath, fileKey);

      await fs.unlink(filePath);

      this.logger.log(`File deleted successfully locally: ${fileKey}`);

      return {
        message: 'File deleted successfully.',
        fileKey,
      };
    } catch (error) {
      this.logger.error(
        `Error deleting local file: ${error.message}`,
        error.stack
      );

      if (error.code === 'ENOENT') {
        throw new NotFoundException('The specified file does not exist.');
      }

      throw new InternalServerErrorException('Error deleting local file.');
    }
  }

  /**
   * Executes downloadFile.
   * @param fileKey Input parameter for downloadFile.
   * @returns The result of downloadFile.
   */
  async downloadFile(fileKey: string): Promise<Buffer> {
    if (this.storageDriver === 's3') {
      try {
        const command = new GetObjectCommand({
          Bucket: this.bucketName,
          Key: fileKey,
        });

        const response = await this.s3Client.send(command);

        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        const stream = response.Body as any;

        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          chunks.push(chunk);
        }

        return Buffer.concat(chunks);
      } catch (error) {
        this.logger.error(`Error downloading file from S3: ${error.message}`);

        if (
          error instanceof Error &&
          ['NoSuchKey', 'NotFound'].includes(error.name)
        ) {
          throw new NotFoundException('File not found in S3.');
        }

        throw new InternalServerErrorException(
          'Error downloading file from S3.'
        );
      }
    }

    try {
      const filePath = join(process.cwd(), this.uploadPath, fileKey);
      return await fs.readFile(filePath);
    } catch (error) {
      this.logger.error(`Error reading local file: ${error.message}`);

      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        throw new NotFoundException('File not found.');
      }

      throw new InternalServerErrorException('Error reading local file.');
    }
  }
}
