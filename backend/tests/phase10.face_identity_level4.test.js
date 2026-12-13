const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const faceIdentity = require('../services/faceIdentityService');
const tryOnImageService = require('../services/tryOnImageService');
const VertexVto001Adapter = require('../services/providers/VertexVto001Adapter');

describe('KD-XX Level 4 — Face & Skin Identity Preservation / Super-Resolution', () => {
  // Helper to create test full-body image (600x900 px)
  async function createTestImage(w = 600, h = 900, color = { r: 240, g: 240, b: 245 }) {
    return await sharp({
      create: {
        width: w,
        height: h,
        channels: 3,
        background: color
      }
    })
      .jpeg()
      .toBuffer();
  }

  it('01. calculateHeadROI computes correct anatomical head & neck bounding box', () => {
    const roi = faceIdentity.calculateHeadROI({ width: 600, height: 900 });

    assert.equal(roi.top, 0);
    assert.ok(roi.height >= Math.floor(900 * 0.28));
    assert.ok(roi.height <= Math.floor(900 * 0.35));
    assert.ok(roi.left > 0);
    assert.ok(roi.left + roi.width <= 600);
    assert.equal(roi.collarRatio, 0.78);
  });

  it('02. extractHeadROI extracts real face region without dimension loss', async () => {
    const originalBuffer = await createTestImage(600, 900);
    const roi = faceIdentity.calculateHeadROI({ width: 600, height: 900 });

    const headBuffer = await faceIdentity.extractHeadROI(originalBuffer, roi);
    assert.ok(Buffer.isBuffer(headBuffer));

    const meta = await sharp(headBuffer).metadata();
    assert.equal(meta.width, roi.width);
    assert.equal(meta.height, roi.height);
  });

  it('03. createNecklineFeatherMaskBuffer produces solid 255 on face and soft falloff at collar', () => {
    const width = 100;
    const height = 100;
    const mask = faceIdentity.createNecklineFeatherMaskBuffer(width, height, {
      collarStartRatio: 0.75,
      collarEndRatio: 0.95
    });

    assert.equal(mask.length, width * height * 4);

    // Mid-face (y=30, x=50) should be 100% solid (alpha = 255)
    const midFaceIdx = (30 * width + 50) * 4 + 3;
    assert.equal(mask[midFaceIdx], 255);

    // Collar transition zone (y=85, x=50) should have intermediate alpha
    const collarIdx = (85 * width + 50) * 4 + 3;
    const collarAlpha = mask[collarIdx];
    assert.ok(collarAlpha > 0 && collarAlpha < 255);

    // Deep collar zone (y=98, x=50) should be 0 (revealing AI garment)
    const deepCollarIdx = (98 * width + 50) * 4 + 3;
    assert.equal(mask[deepCollarIdx], 0);
  });

  it('04. blendFaceIdentity overlays original head onto fitted body cleanly', async () => {
    const originalBuffer = await createTestImage(600, 900, { r: 255, g: 220, b: 200 }); // skin-toned
    const fittedBuffer = await createTestImage(600, 900, { r: 40, g: 40, b: 60 });     // dark garment

    const headRoi = faceIdentity.calculateHeadROI({ width: 600, height: 900 });
    const blended = await faceIdentity.blendFaceIdentity({
      originalBuffer,
      fittedBodyBuffer: fittedBuffer,
      headRoi
    });

    assert.ok(Buffer.isBuffer(blended));
    const meta = await sharp(blended).metadata();
    assert.equal(meta.width, 600);
    assert.equal(meta.height, 900);
  });

  it('05. enhanceSuperResolutionClarity applies unsharp sharpening convolution cleanly', async () => {
    const testBuffer = await createTestImage(600, 900);
    const sharpened = await faceIdentity.enhanceSuperResolutionClarity(testBuffer);

    assert.ok(Buffer.isBuffer(sharpened));
    const meta = await sharp(sharpened).metadata();
    assert.equal(meta.width, 600);
    assert.equal(meta.height, 900);
    assert.equal(meta.format, 'jpeg');
  });

  it('06. preserveIdentityAndEnhance runs full Level 4 Face Lock + Super-Resolution pipeline', async () => {
    const originalBuffer = await createTestImage(600, 900, { r: 255, g: 220, b: 200 });
    const fittedBuffer = await createTestImage(600, 900, { r: 50, g: 50, b: 70 });

    const result = await faceIdentity.preserveIdentityAndEnhance({
      originalBuffer,
      fittedBuffer,
      options: {
        enableFaceLock: true,
        enableSuperResolution: true,
        poseAnalysis: { zones: { upper: { status: 'NORMAL' } } }
      }
    });

    assert.ok(Buffer.isBuffer(result.enhancedBuffer));
    assert.ok(result.headRoi);
    assert.equal(result.telemetry.mode, 'FACE_IDENTITY_AND_SUPER_RESOLUTION_V4');
    assert.equal(result.telemetry.faceLockApplied, true);
    assert.equal(result.telemetry.superResolutionApplied, true);
    assert.equal(result.telemetry.dimensions.width, 600);
    assert.equal(result.telemetry.dimensions.height, 900);
  });

  it('07. blendFaceIdentity safely aligns mismatched original and fitted dimensions', async () => {
    const originalLarge = await createTestImage(800, 1200, { r: 250, g: 220, b: 205 });
    const fittedSmaller = await createTestImage(600, 900, { r: 30, g: 40, b: 50 });

    const headRoi = faceIdentity.calculateHeadROI({ width: 600, height: 900 });
    const blended = await faceIdentity.blendFaceIdentity({
      originalBuffer: originalLarge,
      fittedBodyBuffer: fittedSmaller,
      headRoi
    });

    const meta = await sharp(blended).metadata();
    assert.equal(meta.width, 600);
    assert.equal(meta.height, 900);
  });

  it('08. TryOnImageService upscales low-res person image to HD canvas preserving exact aspect ratio', async () => {
    const smallPortrait = await createTestImage(491, 625, { r: 220, g: 225, b: 230 });
    const prepared = await tryOnImageService.preprocessForTryOn(smallPortrait, {
      minTargetDimension: 1280,
      maxUpscaleFactor: 2.2
    });

    assert.equal(prepared.transformed, true);
    assert.equal(prepared.height, 1280);
    assert.ok(prepared.width >= 1004 && prepared.width <= 1008, `Expected ~1006 width, got ${prepared.width}`);
    assert.ok(prepared.base64Bytes <= 7 * 1000 * 1000);
  });

  it('09. VertexVto001Adapter sends baseSteps=50 & PNG outputOptions, with safe 400 fallback to minimal parameters', async () => {
    const receivedBodies = [];
    const adapter = new VertexVto001Adapter({
      authService: { getAccessToken: async () => 'mock-token' },
      fetchImpl: async (_url, opts) => {
        const parsed = JSON.parse(opts.body);
        receivedBodies.push(parsed);
        if (receivedBodies.length === 1) {
          return {
            ok: false,
            status: 400,
            headers: new Map(),
            json: async () => ({
              error: { code: 400, status: 'INVALID_ARGUMENT', message: 'Invalid JSON payload: unknown name "baseSteps"' }
            })
          };
        }
        return {
          ok: true,
          status: 200,
          headers: new Map([['x-goog-request-id', 'req-fallback-ok']]),
          json: async () => ({
            predictions: [{ bytesBase64Encoded: 'A'.repeat(160) }]
          })
        };
      }
    });

    const out = await adapter.executeTryOn({ personBase64: 'cGVyc29u', productBase64: 'cHJvZHVjdA==' });
    assert.equal(out.vertexRequestId, 'req-fallback-ok');
    assert.equal(receivedBodies.length, 2);
    assert.equal(receivedBodies[0].parameters.baseSteps, 50);
    assert.equal(receivedBodies[0].parameters.outputOptions?.mimeType, 'image/png');
    assert.deepEqual(receivedBodies[1].parameters, { sampleCount: 1 });
  });
});
