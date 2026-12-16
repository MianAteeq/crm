import { useEffect, useState } from 'react';
import { apiClient } from '../../services/apiClient';

type Workflow = 'direct' | 'draft';
interface Creator {
  nickname: string;
  privacy: string[];
  max_duration: number;
  comment: boolean;
  duet: boolean;
  stitch: boolean;
}
interface PostingStatus {
  id: number;
  workflow: Workflow;
  status: string;
  message: string | null;
}

const path = '/v1/social/tiktok';
const quiet = { headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' } };
const control = 'rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-50';
const labels: Record<string, string> = {
  queued: 'Queued', starting: 'Starting upload', processing: 'Waiting for TikTok',
  published: 'Post confirmed by TikTok', draft_delivered: 'Sent to TikTok as a draft',
  failed: 'Failed', unconfirmed: 'Outcome unconfirmed',
};

export function TikTokPostHistory() {
  const [posts, setPosts] = useState<PostingStatus[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await apiClient.get<PostingStatus[]>(path + '/posts', quiet);
        if (active) {
          setPosts(response.data);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    const timer = window.setInterval(load, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  if (!posts.length && !failed) return null;
  return (
    <div className="space-y-2 border-t border-slate-200 pt-3">
      <h3 className="font-semibold">Recent TikTok requests</h3>
      {failed && <p role="status">Could not refresh TikTok status. The next check will retry.</p>}
      {posts.map(post => (
        <p key={post.id} className="text-xs text-slate-600">
          {post.workflow === 'direct' ? 'Direct Post' : 'Draft upload'} · {labels[post.status] ?? 'Waiting for status'}
          {post.message && <span className="block">{post.message}</span>}
        </p>
      ))}
    </div>
  );
}

export default function TikTokComposer({ accountId, accountName, workflow, close }: {
  accountId: number; accountName: string; workflow: Workflow; close: () => void;
}) {
  const direct = workflow === 'direct';
  const [creator, setCreator] = useState<Creator>();
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [duration, setDuration] = useState<number>();
  const [caption, setCaption] = useState('');
  const [privacy, setPrivacy] = useState('');
  const [interactions, setInteractions] = useState({ comment: false, duet: false, stitch: false });
  const [disclosure, setDisclosure] = useState(false);
  const [ownBrand, setOwnBrand] = useState(false);
  const [branded, setBranded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState<PostingStatus>();
  const [error, setError] = useState('');
  const [requestId, setRequestId] = useState<string>();

  useEffect(() => {
    if (!direct) return;
    let active = true;
    apiClient.get<Creator>(path + '/' + accountId + '/creator', quiet)
      .then(response => { if (active) setCreator(response.data); })
      .catch(failure => { if (active) setError(failure.response?.data?.message ?? 'Could not load TikTok creator settings.'); });
    return () => { active = false; };
  }, [accountId, direct]);

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const durationLimit = direct ? Math.min(creator?.max_duration ?? 0, 600) : 600;
  const validDuration = duration !== undefined && duration >= 3 && duration <= durationLimit;
  const ready = file && file.size <= 32 * 1024 * 1024 && validDuration && confirmed
    && (!direct || (creator && privacy && !branded && (!disclosure || ownBrand)));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || !file || busy || submitted) return;
    setBusy(true);
    setError('');
    const key = requestId ?? crypto.randomUUID();
    setRequestId(key);
    const body = new FormData();
    body.append('request_id', key);
    body.append('workflow', workflow);
    body.append('confirmed', '1');
    body.append('video', file);
    if (direct) {
      body.append('caption', caption);
      body.append('privacy', privacy);
      for (const [name, enabled] of Object.entries({ ...interactions, disclosure, own_brand: ownBrand, branded })) {
        body.append(name, enabled ? '1' : '0');
      }
    }
    try {
      const response = await apiClient.post<PostingStatus>(path + '/' + accountId + '/posts', body, quiet);
      setSubmitted(response.data);
    } catch (failure: any) {
      const errors = Object.values(failure.response?.data?.errors ?? {}).flat();
      setError(String(errors[0] ?? failure.response?.data?.message ?? 'Could not confirm the request. Retry the same submission.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-3 rounded-xl border border-slate-200 p-4" onSubmit={submit}
      onChange={() => { if (confirmed) setConfirmed(false); }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{direct ? 'Direct Post' : 'Send to TikTok draft'} · {creator?.nickname ?? accountName}</h3>
        <button type="button" className={control} onClick={close} disabled={busy}>Close</button>
      </div>
      <p className="text-xs text-slate-600">
        {direct ? 'Sandbox restrictions apply. Only private test posts are supported.'
          : 'This sends a draft. Open the TikTok inbox notification to finish editing and publish.'}
      </p>
      {submitted ? <p role="status">{submitted.message ?? labels[submitted.status]}. See Recent TikTok requests for updates.</p> : (
        <fieldset className="space-y-3" disabled={busy}>
          <label className="block">H.264 MP4 video (up to 32 MiB)
            <input className="block" type="file" accept="video/mp4,.mp4" required onChange={event => {
              setDuration(undefined);
              setFile(event.target.files?.[0]);
            }} />
          </label>
          {preview && <video className="max-h-72 rounded-lg" key={preview} src={preview} controls
            onLoadedMetadata={event => setDuration(event.currentTarget.duration)} />}
          {file && file.size > 32 * 1024 * 1024 && <p>Choose a video under 32 MiB.</p>}
          {duration !== undefined && durationLimit > 0 && !validDuration && <p>Choose a video from 3 to {durationLimit} seconds.</p>}
          {direct && (creator ? <>
            <label className="block">Caption
              <textarea className={control + ' block w-full'} value={caption} maxLength={2200} onChange={e => setCaption(e.target.value)} />
            </label>
            <label className="block">Who can view this video?
              <select className={control + ' block'} value={privacy} required onChange={e => setPrivacy(e.target.value)}>
                <option value="">Choose privacy</option>
                {creator.privacy.map(option => <option key={option} value={option}>Only me</option>)}
              </select>
            </label>
            {(!creator.privacy.length || !creator.max_duration) && <p>TikTok hasn’t made private posting available for this creator. Check the TikTok account and try again later.</p>}
            <div className="flex flex-wrap gap-3">
              {(['comment', 'duet', 'stitch'] as const).map(setting => (
                <label key={setting}><input type="checkbox" checked={interactions[setting]} disabled={!creator[setting]}
                  onChange={e => setInteractions({ ...interactions, [setting]: e.target.checked })} /> Allow {setting}</label>
              ))}
            </div>
            <label className="block"><input type="checkbox" checked={disclosure} onChange={e => {
              setDisclosure(e.target.checked); setOwnBrand(false); setBranded(false);
            }} /> Disclose commercial content</label>
            {disclosure && <>
              <label className="block"><input type="checkbox" checked={ownBrand} onChange={e => setOwnBrand(e.target.checked)} /> Your brand</label>
              <label className="block"><input type="checkbox" checked={branded} onChange={e => setBranded(e.target.checked)} /> Branded content</label>
              {branded && <p>Branded content cannot use private visibility. It is unavailable in this Sandbox.</p>}
              {ownBrand && <p>Your video will be labeled Promotional content.</p>}
            </>}
          </> : !error && <p>Loading TikTok creator settings…</p>)}
          <label className="block">
            <input type="checkbox" checked={confirmed} onChange={e => {
              e.stopPropagation();
              setConfirmed(e.target.checked);
            }} /> {direct ? <>I confirm these settings. By posting, I agree to TikTok’s <a className="underline" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer">Music Usage Confirmation</a>.</>
              : 'I confirm that I want to send this video to TikTok as a draft.'}
          </label>
          <button className={control} disabled={!ready || busy} type="submit">
            {busy ? 'Sending request…' : direct ? 'Post to TikTok' : 'Send to TikTok draft'}
          </button>
        </fieldset>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
