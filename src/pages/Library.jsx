import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RESOURCES } from '../data/resources';
import { AREAS } from '../lib/areas';
import { coverUrlWithFallback, isBlankCover } from '../lib/progress';
import { track } from '../lib/analytics';

const KINDS = [['', 'Everything'], ['book', 'Books'], ['video', 'Videos and podcasts'], ['article', 'Articles']];
const kindOf = (item) => (item.type === 'podcast' ? 'video' : item.type);
const NAMES = { book: 'Book', video: 'Video', podcast: 'Podcast', article: 'Article' };

function Cover({ item }) {
  const [failed, setFailed] = useState(!item.coverImageUrl);
  if (failed) return <div className="cover is-blank" aria-hidden="true">{item.title}</div>;
  return <img className="cover" src={coverUrlWithFallback(item.coverImageUrl)} alt="" loading="lazy" onError={() => setFailed(true)} onLoad={(e) => { if (isBlankCover(e.target)) setFailed(true); }} />;
}

function Player({ item }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return <iframe className="screen" src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=1`} title={item.title} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />;
  }
  return (
    <button type="button" className="screen" onClick={() => { setPlaying(true); track('resource_clicked', { kind: 'video' }); }} aria-label={`Play ${item.title}`}>
      <img src={`https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`} alt="" loading="lazy" />
      <span>Play</span>
    </button>
  );
}

function Item({ item }) {
  const out = (href, label, kind) => href && (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('resource_clicked', { kind })}>{label}</a>
  );
  return (
    <li className={`item is-${kindOf(item)}`}>
      {item.type === 'book' && <Cover item={item} />}
      {item.youtubeId && <Player item={item} />}
      <div>
        <h3>{item.title}</h3>
        <p className="soft">{[NAMES[item.type], item.author, item.source].filter(Boolean).join(', ')}</p>
        <p>{item.description}</p>
        <p className="row">
          {out(item.amazonLink, 'Amazon', 'amazon')}
          {out(item.audibleLink, 'Audible', 'audible')}
          {out(item.goodreadsLink, 'Goodreads', 'goodreads')}
          {out(item.link, 'Read it', 'article')}
        </p>
      </div>
    </li>
  );
}

export default function Library() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const area = params.get('area') || '';
  const kind = params.get('kind') || '';
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const words = search.trim().toLowerCase();
  const found = RESOURCES.filter((item) => (!area || item.dimension === area) && (!kind || kindOf(item) === kind)
    && (!words || `${item.title} ${item.author} ${item.description}`.toLowerCase().includes(words)));

  return (
    <>
      <h1>Library</h1>
      <p className="lead">Books, talks and articles for each part of life.</p>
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
      <p className="sr-only" role="status">{found.length} found</p>
      {found.length === 0 && <p className="block">Nothing matches that. Try a different word or part of life.</p>}
      {AREAS.map(({ key, label }) => {
        const items = found.filter((item) => item.dimension === key).sort((a, b) => a.order - b.order);
        return items.length > 0 && (
          <section key={key} className="shelf">
            <h2>{label}</h2>
            <ul>{items.map((item) => <Item key={item.id} item={item} />)}</ul>
          </section>
        );
      })}
    </>
  );
}
