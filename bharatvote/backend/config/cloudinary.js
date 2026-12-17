const { v2: cloudinary } = require('cloudinary');
const env = require('./env');

const isConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

/**
 * Upload an image buffer to Cloudinary when configured, otherwise return
 * a safe base64 data URI preview so local development works without keys.
 */
async function uploadCandidateImage(fileBuffer, mimetype, folder = 'bharatvote/candidates') {
  if (!isConfigured) {
    const base64 = fileBuffer.toString('base64');
    return {
      url: `data:${mimetype};base64,${base64}`,
      publicId: `local-${Date.now()}`,
      provider: 'local-fallback',
    };
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 600, height: 600, crop: 'fill', gravity: 'face' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          provider: 'cloudinary',
        });
      }
    );
    stream.end(fileBuffer);
  });
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured: isConfigured,
  uploadCandidateImage,
};
