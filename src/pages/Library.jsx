import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { RESOURCES } from '../data/resources';
import { AREAS } from '../lib/areas';
import { isBlankCover } from '../lib/progress';
import { within } from '../lib/save';
import { track } from '../lib/analytics';
import { Problem } from '../components/ui';

const KINDS = [['', 'Everything'], ['free', 'Free to watch or read'], ['book', 'Books'], ['video', 'Videos and podcasts'], ['article', 'Articles'], ['saved', 'Saved for later']];
const kindOf = (item) => (item.type === 'podcast' ? 'video' : item.type);
const NAMES = { book: 'Book', video: 'Video', podcast: 'Podcast', article: 'Article' };

function Cover({ item }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="cover is-blank" aria-hidden="true">{item.title}</div>;
  return <img className="cover" src={`https://covers.openlibrary.org/b/isbn/${item.ref}-M.jpg?default=false`} alt="" loading="lazy" onError={() => setFailed(true)} onLoad={(e) => { if (isBlankCover(e.target)) setFailed(true); }} />;
}

function Player({ item }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return <iframe className="screen" src={`https://www.youtube-nocookie.com/embed/${item.ref}?autoplay=1`} title={item.title} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />;
  }
  return (
    <button type="button" className="screen" onClick={() => { setPlaying(true); track('resource_clicked', { kind: 'video' }); }} aria-label={`Play ${item.title}`}>
      <img src={`https://img.youtube.com/vi/${item.ref}/mqdefault.jpg`} alt="" loading="lazy" />
      <span>Play</span>
    </button>
  );
}

function Item({ item, saved, canSave, onSave }) {
  const out = (href, label, kind) => (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('resource_clicked', { kind })}>{label}<span className="sr-only">: {item.title}</span></a>
  );
  return (
    <li className={`item is-${kindOf(item)}`}>
      {item.type === 'book' && <Cover item={item} />}
      {kindOf(item) === 'video' && <Player item={item} />}
      <div>
        {item.start && <p className="start-here">start here</p>}
        <h3>{item.title}</h3>
        <p className="soft">{[NAMES[item.type], item.author, item.source].filter(Boolean).join(', ')}</p>
        <p>{item.description}</p>
        <p className="row">
          {item.type === 'book' && out(`https://search.worldcat.org/search?q=bn%3A${item.ref}`, 'Find in a library', 'library')}
          {item.type === 'book' && out(`https://www.goodreads.com/book/isbn/${item.ref}`, 'Goodreads', 'goodreads')}
          {item.type === 'book' && out(`https://www.amazon.com/s?k=${item.ref}`, 'Amazon', 'amazon')}
          {item.type === 'article' && out(item.ref, 'Read it', 'article')}
          <button type="button" className="link" aria-pressed={saved} disabled={!canSave} onClick={() => onSave(item.id)}>{saved ? 'Saved' : 'Save for later'}<span className="sr-only">: {item.title}</span></button>
        </p>
      </div>
    </li>
  );
}

export default function Library({ user }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  // null until the saved list has loaded, so a quick tap can't replace it.
  const [list, setSaved] = useState(null);
  const saved = list || [];
  const [problem, setProblem] = useState('');
  const area = params.get('area') || '';
  const kind = params.get('kind') || '';

  useEffect(() => {
    within(getDoc(doc(db, 'users', user.uid, 'preferences', 'library')))
      .then((snap) => setSaved((snap.exists() && snap.data().saved) || []))
      .catch(() => setProblem('We couldn’t load what you’ve saved. Everything else is here.'));
  }, [user.uid]);

  const save = async (id) => {
    const before = saved;
    const next = saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id];
    setSaved(next);
    setProblem('');
    try {
      await within(setDoc(doc(db, 'users', user.uid, 'preferences', 'library'), { saved: next }, { merge: true }));
    } catch {
      setSaved(before);
      setProblem('That didn’t save. Check your connection and try again.');
    }
  };
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const words = search.trim().toLowerCase();
  const fits = (item) => !kind || (kind === 'saved' ? saved.includes(item.id) : kind === 'free' ? item.type !== 'book' : kindOf(item) === kind);
  const found = RESOURCES.filter((item) => (!area || item.dimension === area) && fits(item)
    && (!words || `${item.title} ${item.author} ${item.source} ${item.description}`.toLowerCase().includes(words)));

  return (
    <>
      <h1>Library</h1>
      <p className="lead">A few good things to read and watch for each part of life. Take what’s useful.</p>
      <div className="filters">
        <input type="search" aria-label="Search the library" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Part of life" value={area} onChange={(e) => update('area', e.target.value)}>
          <option value="">Every part of life</option>
          {AREAS.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Kind" value={kind} onChange={(e) => update('kind', e.target.value)}>
          {KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <Problem>{problem}</Problem>
      <p className="sr-only" role="status">{found.length} found</p>
      {found.length === 0 && (
        <p className="block">{kind === 'saved' && !saved.length ? 'Nothing saved yet. Choose “Save for later” on anything you’d like to come back to.' : 'Nothing matches that. Try a different word or part of life.'}</p>
      )}
      {AREAS.map(({ key, label }) => {
        const items = found.filter((item) => item.dimension === key);
        return items.length > 0 && (
          <section key={key} className="shelf">
            <h2>{label}</h2>
            <ul>{items.map((item) => <Item key={item.id} item={item} saved={saved.includes(item.id)} canSave={list !== null} onSave={save} />)}</ul>
          </section>
        );
      })}
      <p className="block soft">These are for reading and thinking, not medical, legal or financial advice. If you’re struggling, please talk to someone you trust or a professional.</p>
    </>
  );
}
