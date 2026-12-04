import multer from 'multer';
import { Readable } from 'stream';
import { streamUploadOptions } from './multer.stream.engine';

jest.mock('./upload.factory', () => ({
  UploadFactory: { createStorage: () => ({}) },
}));
jest.mock('./custom.upload.validation', () => ({
  getMaxSize: () => 1024 * 1024,
  uploadStreamToStorage: jest.fn(),
}));

// Runs multer on a raw multipart body and returns the parsed file.
function parse(options: multer.Options, name: Buffer) {
  const boundary = 'b0undary';
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="`),
    name,
    Buffer.from(`"\r\nContent-Type: image/png\r\n\r\nPNG\r\n--${boundary}--\r\n`),
  ]);
  const req: any = Readable.from([body]);
  req.headers = {
    'content-type': `multipart/form-data; boundary=${boundary}`,
    'content-length': String(body.length),
    'transfer-encoding': undefined,
  };
  return new Promise<Express.Multer.File>((resolve, reject) => {
    multer(options).single('file')(req, {} as any, (err: unknown) =>
      err ? reject(err) : resolve(req.file)
    );
  });
}

const keepName: multer.StorageEngine = {
  _handleFile(_req, file, cb) {
    file.stream.resume();
    file.stream.on('end', () => cb(null, { originalname: file.originalname }));
  },
  _removeFile(_req, _file, cb) {
    cb(null);
  },
};

describe('upload file names', () => {
  const name = '3.08.35 PM — résumé.png';

  it('reads the browser file name as UTF-8', async () => {
    const options = { ...streamUploadOptions(), storage: keepName };
    const file = await parse(options, Buffer.from(name, 'utf8'));
    expect(file.originalname).toBe(name);
  });

  it('would garble the same name with the latin1 default', async () => {
    const file = await parse({ storage: keepName }, Buffer.from(name, 'utf8'));
    expect(file.originalname).not.toBe(name);
  });
});
