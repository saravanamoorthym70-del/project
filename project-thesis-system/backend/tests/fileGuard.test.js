const AdmZip = require('adm-zip');
const { inspectFile } = require('../middleware/upload');

const cfg = { allowedExtensions: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'], maxFileSizeMB: 5 };
const mk = (name, buffer) => ({ originalname: name, buffer, size: buffer.length });
const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'), Buffer.alloc(64)]);

describe('file guard', () => {
  test('accepts a real PDF', async () => {
    const f = mk('thesis.pdf', pdf);
    await inspectFile(f, cfg);
    expect(f.checksum).toHaveLength(64);
    expect(f.extension).toBe('pdf');
  });
  test('rejects a Windows executable renamed to .pdf', async () => {
    const exe = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200)]);
    await expect(inspectFile(mk('report.pdf', exe), cfg)).rejects.toMatchObject({ status: 415 });
  });
  test('rejects extensions outside the allow-list', async () => {
    await expect(inspectFile(mk('run.exe', pdf), cfg)).rejects.toMatchObject({ status: 415 });
    await expect(inspectFile(mk('noext', pdf), cfg)).rejects.toMatchObject({ status: 415 });
  });
  test('rejects a PDF whose content is actually a zip', async () => {
    const z = new AdmZip(); z.addFile('a.txt', Buffer.from('hi'));
    await expect(inspectFile(mk('fake.pdf', z.toBuffer()), cfg)).rejects.toMatchObject({ status: 415 });
  });
  test('accepts a clean zip and rejects a path-traversal zip', async () => {
    const ok = new AdmZip(); ok.addFile('src/index.js', Buffer.from('console.log(1)'));
    await inspectFile(mk('code.zip', ok.toBuffer()), cfg);
    // adm-zip sanitises names when writing, so patch the raw bytes to build a malicious archive.
    const bad = new AdmZip(); bad.addFile('xx/xx/etc/passwd', Buffer.from('x'));
    const buf = bad.toBuffer();
    const from = Buffer.from('xx/xx/etc/passwd'); const to = Buffer.from('../../etc/passwd');
    let i; while ((i = buf.indexOf(from)) !== -1) to.copy(buf, i);
    await expect(inspectFile(mk('evil.zip', buf), cfg)).rejects.toMatchObject({ status: 415 });
  });
  test('enforces the configured size limit', async () => {
    const big = Buffer.concat([pdf, Buffer.alloc(6 * 1024 * 1024)]);
    await expect(inspectFile(mk('big.pdf', big), cfg)).rejects.toMatchObject({ status: 413 });
  });
});
