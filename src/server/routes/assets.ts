import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { archiveAsset, createAsset, getAsset, listAssets, nearbyCheck, updateAssetWithImage, type AssetInput, type AssetQuery } from '../domain/assets.ts';
import type { KsaBorder } from '../domain/ksa-border.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { processImage, removeImageFile, type ImageChange } from '../images/images.ts';
import { LogEvents } from '../logging/log-events.ts';

/**
 * Asset routes (F-02, F-04). Read: any signed-in user. Change: Admin (BR-01). The request types do not contain `number`,
 * `registeredOn` or `archived`, so a client cannot set them (tech spec §4). A change is JSON, or multipart with the
 * fields `data` (the same JSON) and optionally `image` (a file) or `removeImage` (`true`): P-07, FR-015.
 */
type Params = { id: string };

function idOf(request: FastifyRequest<{ Params: Params }>): number {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new DomainError(404, ErrorCodes.NotFound);
  return id;
}

interface Form {
  input: AssetInput;
  /** The uploaded bytes, already read (the multipart limit stops them at 5 MB + 1). */
  upload: Buffer | undefined;
  remove: boolean;
}

const bad = (field: string): DomainError => new DomainError(400, ErrorCodes.Validation, [{ field, code: 'FORMAT' }]);

/**
 * JSON as before, or the multipart form: `data` JSON, one `image` file, `removeImage`. A refusal is remembered and thrown
 * only after the whole body has been read, so the browser is never answered while it is still sending (it would see a
 * dropped connection instead of the message).
 */
async function readForm(request: FastifyRequest): Promise<Form> {
  if (!request.isMultipart()) return { input: (request.body ?? {}) as AssetInput, upload: undefined, remove: false };
  let input: AssetInput = {};
  let upload: Buffer | undefined;
  let remove = false;
  let refusal: DomainError | undefined;
  for await (const part of request.parts()) {
    if (part.type === 'file') {
      if (part.fieldname !== 'image') {
        part.file.resume();
        continue;
      }
      const bytes = await part.toBuffer();
      if (part.file.truncated) {
        refusal ??= new DomainError(413, ErrorCodes.ImageTooLarge);
        request.log.warn({ event: LogEvents.ImageRejected, code: ErrorCodes.ImageTooLarge, by: (request.user as { id: number }).id }, 'Image refused');
      } else upload = bytes;
    } else if (part.fieldname === 'data') {
      try {
        const parsed: unknown = JSON.parse(String(part.value));
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('not an object');
        input = parsed as AssetInput;
      } catch {
        refusal ??= bad('data');
      }
    } else if (part.fieldname === 'removeImage') {
      remove = part.value === 'true';
    }
  }
  if (refusal) throw refusal;
  return { input, upload, remove };
}

export function assetRoutes(api: FastifyInstance, { db, clock, border, dataDir }: { db: Db; clock: Clock; border: KsaBorder; dataDir: string }): void {
  const admin = { config: { access: 'admin' as const } };
  const user = { config: { access: 'user' as const } };
  const by = (request: FastifyRequest) => (request.user as { id: number }).id;

  api.get<{ Querystring: AssetQuery }>('/assets', user, async (request) => listAssets(db, request.query));
  api.get<{ Params: Params }>('/assets/:id', user, async (request) => getAsset(db, idOf(request)));

  /** P-07 steps 1–5 before the database; a refusal here changes nothing. The new file is removed if the save fails. */
  const withImage = async <T>(form: Form, request: FastifyRequest, save: (image: ImageChange | undefined) => T, used: (result: T) => boolean): Promise<T> => {
    let stored: Awaited<ReturnType<typeof processImage>> | undefined;
    if (form.upload) {
      try {
        stored = await processImage(dataDir, form.upload);
      } catch (error) {
        if (error instanceof DomainError) request.log.warn({ event: LogEvents.ImageRejected, code: error.code, by: by(request) }, 'Image refused');
        throw error;
      }
    }
    try {
      const result = save(stored ? { set: stored } : form.remove ? { remove: true } : undefined);
      // A repeated create request answers the first asset: the new file belongs to nothing.
      if (stored && !used(result)) await removeImageFile(dataDir, stored.file);
      return result;
    } catch (error) {
      if (stored) await removeImageFile(dataDir, stored.file);
      throw error;
    }
  };

  /** P-07 step 7: after the commit; a failure leaves an orphan for the sweeper, never an error for the user. */
  const dropOld = async (request: FastifyRequest, file: string | null): Promise<void> => {
    if (file && !(await removeImageFile(dataDir, file))) request.log.warn({ event: LogEvents.ImageFileNotDeleted, file }, 'An old image file could not be deleted');
  };

  api.post('/assets', admin, async (request, reply) => {
    const form = await readForm(request);
    const { asset, created } = await withImage(form, request, (image) => createAsset(db, clock, border, form.input, image && 'set' in image ? image.set : undefined), (r) => r.created);
    if (created) request.log.info({ event: LogEvents.AssetCreated, assetId: asset.id, number: asset.number, by: by(request) }, 'Asset created');
    return reply.code(created ? 201 : 200).send(asset);
  });

  api.patch<{ Params: Params }>('/assets/:id', admin, async (request) => {
    const id = idOf(request);
    const form = await readForm(request);
    const { asset, replacedFile } = await withImage(form, request, (image) => updateAssetWithImage(db, clock, border, id, form.input, image), () => true);
    await dropOld(request, replacedFile);
    request.log.info({ event: LogEvents.AssetUpdated, assetId: asset.id, by: by(request) }, 'Asset updated');
    return asset;
  });

  api.post<{ Params: Params; Body: { version?: unknown } }>('/assets/:id/archive', admin, async (request, reply) => {
    const id = idOf(request);
    archiveAsset(db, clock, id, request.body ?? {});
    request.log.info({ event: LogEvents.AssetArchived, assetId: id, by: by(request) }, 'Asset archived');
    return reply.code(204).send();
  });

  api.post<{ Body: { lat?: unknown; lng?: unknown; categoryId?: unknown; excludeId?: unknown } }>('/assets/nearby-check', admin, async (request) => ({
    matches: nearbyCheck(db, request.body ?? {}),
  }));
}
