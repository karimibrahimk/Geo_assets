import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { IMAGE_FILE, imageDir, MIME, type ImageType } from '../images/images.ts';
import { LogEvents } from '../logging/log-events.ts';

/**
 * FR-015 / ADR-0009: an image is served only to a signed-in user, only under the stored name shape (no path can get
 * out of the folder), privately cached. A row whose file is gone answers 404 and is logged; the screen shows "image
 * unavailable" instead of a broken picture.
 */
export function imageRoutes(api: FastifyInstance, { dataDir }: { dataDir: string }): void {
  api.get<{ Params: { file: string } }>('/images/:file', { config: { access: 'user' as const } }, async (request, reply) => {
    const { file } = request.params;
    if (!IMAGE_FILE.test(file)) throw new DomainError(404, ErrorCodes.NotFound);
    const path = join(imageDir(dataDir), file);
    const stream = createReadStream(path);
    // A client that leaves before the file is sent must not keep the handle open (Windows then cannot delete the file).
    request.raw.once('close', () => stream.destroy());
    try {
      // Wait for the open so a missing file is a clean 404 and not a half-sent answer.
      await new Promise<void>((resolve, reject) => {
        stream.once('open', () => resolve());
        stream.once('error', reject);
      });
    } catch {
      request.log.error({ event: LogEvents.ImageFileMissing, file }, 'An asset image file is missing');
      throw new DomainError(404, ErrorCodes.NotFound);
    }
    return reply.header('Cache-Control', 'private, max-age=3600').type(MIME[file.slice(file.lastIndexOf('.') + 1) as ImageType]).send(stream);
  });
}
