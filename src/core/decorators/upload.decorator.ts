import {
  FileTypeValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
  UnsupportedMediaTypeException,
  UseInterceptors,
  applyDecorators,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiPayloadTooLargeResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import {
  PayloadTooLargeErrorDto,
  UnsupportedMediaTypeErrorDto,
} from '../enums/errors/dtos/error.dto';

// 🧠 Tamanho máximo (10 MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// 🧠 Número máximo de arquivos em upload múltiplo
const MAX_FILES_COUNT = 10;

/**
 * Decorator Swagger + interceptor para upload de arquivos (single file)
 */
export function FileUploadDecorator(
  fileTypeRegex: RegExp,
  exampleMime: string,
  fieldName = 'file'
) {
  return applyDecorators(
    UseInterceptors(
      FileInterceptor(fieldName, {
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req, file, callback) => {
          if (!file.originalname.match(fileTypeRegex)) {
            return callback(
              new UnsupportedMediaTypeException(
                'Invalid or unsupported file format'
              ),
              false
            );
          }
          callback(null, true);
        },
      })
    ),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          [fieldName]: {
            type: 'string',
            format: 'binary',
            description: `Upload file (${exampleMime})`,
          },
        },
      },
    }),
    ApiPayloadTooLargeResponse({
      description: 'Payload Too Large - File size exceeds allowed limit',
      type: PayloadTooLargeErrorDto,
    }),
    ApiUnsupportedMediaTypeResponse({
      description:
        'Unsupported Media Type - Invalid or unsupported file format',
      type: UnsupportedMediaTypeErrorDto,
    })
  );
}

/**
 * Decorator Swagger + interceptor para upload de múltiplos arquivos
 */
export function FilesUploadDecorator(
  fileTypeRegex: RegExp,
  exampleMime: string,
  fieldName = 'files',
  maxCount = MAX_FILES_COUNT
) {
  return applyDecorators(
    UseInterceptors(
      FilesInterceptor(fieldName, maxCount, {
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (req, file, callback) => {
          if (!file.originalname.match(fileTypeRegex)) {
            return callback(
              new UnsupportedMediaTypeException(
                'Invalid or unsupported file format'
              ),
              false
            );
          }
          callback(null, true);
        },
      })
    ),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          [fieldName]: {
            type: 'array',
            items: {
              type: 'string',
              format: 'binary',
            },
            description: `Upload multiple files (${exampleMime}). Max ${maxCount} files.`,
          },
        },
      },
    }),
    ApiPayloadTooLargeResponse({
      description: 'Payload Too Large - File size exceeds allowed limit',
      type: PayloadTooLargeErrorDto,
    }),
    ApiUnsupportedMediaTypeResponse({
      description:
        'Unsupported Media Type - Invalid or unsupported file format',
      type: UnsupportedMediaTypeErrorDto,
    })
  );
}

/**
 * Cria um pipe de validação para arquivos (tamanho + tipo)
 */
export function createFileValidationPipe(fileTypeRegex: RegExp) {
  return new ParseFilePipe({
    validators: [
      new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE }),
      new FileTypeValidator({ fileType: fileTypeRegex }),
    ],
  });
}

// ========================
// SINGLE FILE UPLOADS
// ========================

/**
 * Executes AnyFileUpload.
 * @param fieldName Input parameter for AnyFileUpload.
 * @returns The result of AnyFileUpload.
 */
export const AnyFileUpload = (fieldName = 'file') =>
  FileUploadDecorator(
    // pdf, doc, docx, xlsx, txt, imagens comuns, zip
    /\.(pdf|doc|docx|xls|xlsx|txt|png|jpg|jpeg|gif|zip|rar|csv|json)$/i,
    'PDF, DOC, DOCX, XLSX, TXT, PNG, JPG, GIF, ZIP, RAR, CSV, JSON files',
    fieldName
  );

// 🎵 Arquivos de áudio
/**
 * Executes AudioUpload.
 * @param fieldName Input parameter for AudioUpload.
 * @returns The result of AudioUpload.
 */
export const AudioUpload = (fieldName = 'file') =>
  FileUploadDecorator(
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i,
    'MP3, WAV, OGG, AAC, FLAC, M4A audio files',
    fieldName
  );

// 🎬 Arquivos de vídeo
/**
 * Executes VideoUpload.
 * @param fieldName Input parameter for VideoUpload.
 * @returns The result of VideoUpload.
 */
export const VideoUpload = (fieldName = 'file') =>
  FileUploadDecorator(
    /\.(mp4|avi|mov|mkv|wmv|flv|webm)$/i,
    'MP4, AVI, MOV, MKV, WMV, FLV, WEBM video files',
    fieldName
  );

// ========================
// MULTIPLE FILES UPLOADS
// ========================

/**
 * Executes AnyFilesUpload.
 * @param fieldName Input parameter for AnyFilesUpload.
 * @param maxCount Input parameter for AnyFilesUpload.
 * @returns The result of AnyFilesUpload.
 */
export const AnyFilesUpload = (
  fieldName = 'files',
  maxCount = MAX_FILES_COUNT
) =>
  FilesUploadDecorator(
    /\.(pdf|doc|docx|xls|xlsx|txt|png|jpg|jpeg|gif|zip|rar|csv|json)$/i,
    'PDF, DOC, DOCX, XLSX, TXT, PNG, JPG, GIF, ZIP, RAR, CSV, JSON files',
    fieldName,
    maxCount
  );

// 🎵 Múltiplos arquivos de áudio
/**
 * Executes AudioFilesUpload.
 * @param fieldName Input parameter for AudioFilesUpload.
 * @param maxCount Input parameter for AudioFilesUpload.
 * @returns The result of AudioFilesUpload.
 */
export const AudioFilesUpload = (
  fieldName = 'files',
  maxCount = MAX_FILES_COUNT
) =>
  FilesUploadDecorator(
    /\.(mp3|wav|ogg|aac|flac|m4a)$/i,
    'MP3, WAV, OGG, AAC, FLAC, M4A audio files',
    fieldName,
    maxCount
  );

// 🎬 Múltiplos arquivos de vídeo
/**
 * Executes VideoFilesUpload.
 * @param fieldName Input parameter for VideoFilesUpload.
 * @param maxCount Input parameter for VideoFilesUpload.
 * @returns The result of VideoFilesUpload.
 */
export const VideoFilesUpload = (
  fieldName = 'files',
  maxCount = MAX_FILES_COUNT
) =>
  FilesUploadDecorator(
    /\.(mp4|avi|mov|mkv|wmv|flv|webm)$/i,
    'MP4, AVI, MOV, MKV, WMV, FLV, WEBM video files',
    fieldName,
    maxCount
  );

// 🖼️ Múltiplas imagens
/**
 * Executes ImageFilesUpload.
 * @param fieldName Input parameter for ImageFilesUpload.
 * @param maxCount Input parameter for ImageFilesUpload.
 * @returns The result of ImageFilesUpload.
 */
export const ImageFilesUpload = (
  fieldName = 'files',
  maxCount = MAX_FILES_COUNT
) =>
  FilesUploadDecorator(
    /\.(png|jpg|jpeg|gif|webp|svg|bmp)$/i,
    'PNG, JPG, JPEG, GIF, WEBP, SVG, BMP image files',
    fieldName,
    maxCount
  );
