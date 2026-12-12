import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { UploadCloud } from 'lucide-react';
import { Spinner } from './ui';
import { errMsg } from '../services/api';
import { fmtBytes } from '../utils/format';

const EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'];

/** Picks files, validates them locally, and uploads with a progress bar. `onUpload(files, setProgress)` must return a promise. */
export default function FileUploader({ onUpload, onDone, maxMB = 25, multiple = true }) {
  const input = useRef();
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);

  const pick = (list) => {
    const picked = Array.from(list);
    const bad = picked.find((f) => !EXT.includes(f.name.split('.').pop().toLowerCase()) || f.size > maxMB * 1048576);
    if (bad) return toast.error(`"${bad.name}" is not allowed. Use ${EXT.join(', ')} up to ${maxMB} MB.`);
    const chosen = multiple ? picked.slice(0, 5) : picked.slice(0, 1);
    // Some hosts (Vercel) cap the whole request body, not just each file.
    const cap = Number(import.meta.env.VITE_MAX_REQUEST_MB) || Infinity;
    if (chosen.reduce((a, f) => a + f.size, 0) > cap * 1048576) return toast.error(`Total upload size must be under ${cap} MB per request. Upload fewer files at a time.`);
    setFiles(chosen);
  };
  const submit = async () => {
    setBusy(true); setProgress(0);
    try {
      await onUpload(files, setProgress);
      toast.success('Upload complete');
      setFiles([]); if (input.current) input.current.value = '';
      onDone?.();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <div
        className="flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-ink-300 px-4 py-6 text-center hover:border-brand-500 hover:bg-brand-50"
        onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files); }}
        role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
      >
        <UploadCloud className="mb-2 h-6 w-6 text-ink-400" aria-hidden />
        <p className="text-sm font-medium">Drop files here or click to browse</p>
        <p className="mt-1 text-xs text-ink-500">PDF, DOC, DOCX, PPT, PPTX or ZIP · up to {maxMB} MB each</p>
        <input ref={input} type="file" hidden multiple={multiple} accept=".pdf,.doc,.docx,.ppt,.pptx,.zip" onChange={(e) => pick(e.target.files)} />
      </div>
      {files.length > 0 && (
        <div className="mt-3 space-y-2">
          <ul className="text-sm">
            {files.map((f) => <li key={f.name} className="flex justify-between border-b border-ink-100 py-1"><span className="truncate">{f.name}</span><span className="ml-3 text-ink-500">{fmtBytes(f.size)}</span></li>)}
          </ul>
          {busy && (
            <div className="h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={progress}>
              <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? <><Spinner /> Uploading {progress}%</> : 'Upload'}</button>
            <button className="btn-ghost" disabled={busy} onClick={() => setFiles([])}>Clear</button>
          </div>
        </div>
      )}
    </div>
  );
}
