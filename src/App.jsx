import { useState, useEffect, useRef } from "react";

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const fmt = (y, m, d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const STORAGE_KEY = 'noteboard-v1';

const inp = {
  background:'#1a1d2e', border:'1px solid #2d3148', borderRadius:8,
  color:'#e2e8f0', padding:'9px 12px', fontSize:14, outline:'none',
  width:'100%', boxSizing:'border-box', fontFamily:'inherit',
};

export default function App() {
  const today = new Date();
  const todayKey = fmt(today.getFullYear(), today.getMonth(), today.getDate());

  const [vy, setVy] = useState(today.getFullYear());
  const [vm, setVm] = useState(today.getMonth());
  const [sel, setSel] = useState(todayKey);
  const [notes, setNotes] = useState({});
  const [tab, setTab] = useState('day');
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');
  const [editId, setEditId] = useState(null);
  const [eTitle, setETitle] = useState('');
  const [eBody, setEBody] = useState('');
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setNotes(JSON.parse(raw));
    } catch (e) {
      console.error('Failed to load notes:', e);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
      setSaved(true);
      const t = setTimeout(() => setSaved(false), 1200);
      return () => clearTimeout(t);
    } catch (e) {
      console.error('Failed to save notes:', e);
    }
  }, [notes, ready]);

  const fd = new Date(vy, vm, 1).getDay();
  const dim = new Date(vy, vm+1, 0).getDate();
  const prevM = () => vm === 0 ? (setVm(11), setVy(y=>y-1)) : setVm(m=>m-1);
  const nextM = () => vm === 11 ? (setVm(0), setVy(y=>y+1)) : setVm(m=>m+1);

  const jumpToday = () => {
    setVy(today.getFullYear());
    setVm(today.getMonth());
    setSel(todayKey);
    setTab('day');
    setEditId(null);
    setQuery('');
  };

  const nk = tab === 'general' ? 'general' : sel;
  const cur = notes[nk] || [];

  const addNote = () => {
    if (!nTitle.trim() && !nBody.trim()) return;
    setNotes(p => ({ ...p, [nk]: [...(p[nk]||[]), { id: Date.now(), title: nTitle.trim(), body: nBody.trim() }] }));
    setNTitle(''); setNBody('');
  };

  const delNote = id => setNotes(p => ({ ...p, [nk]: (p[nk]||[]).filter(n => n.id !== id) }));

  const saveEdit = () => {
    setNotes(p => ({ ...p, [nk]: (p[nk]||[]).map(n => n.id === editId ? { ...n, title: eTitle.trim(), body: eBody.trim() } : n) }));
    setEditId(null);
  };

  const searchResults = (() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    Object.entries(notes).forEach(([key, arr]) => {
      if (!Array.isArray(arr)) return;
      arr.forEach(note => {
        if ((note.title||'').toLowerCase().includes(q) || (note.body||'').toLowerCase().includes(q)) {
          results.push({ ...note, dateKey: key });
        }
      });
    });
    return results;
  })();

  const highlight = (text, q) => {
    if (!q || !text) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>{text.slice(0, idx)}<mark style={{ background:'#7c3aed55', color:'#ddd6fe', borderRadius:3, padding:'0 2px' }}>{text.slice(idx, idx+q.length)}</mark>{text.slice(idx+q.length)}</>
    );
  };

  const jumpToNote = (dateKey) => {
    if (dateKey === 'general') {
      setTab('general');
    } else {
      const [y, m, d] = dateKey.split('-').map(Number);
      setVy(y); setVm(m-1); setSel(dateKey); setTab('day');
    }
    setQuery('');
    setEditId(null);
  };

  const formatDateLabel = (key) => {
    if (key === 'general') return '📋 General';
    const [y, m, d] = key.split('-').map(Number);
    return `📅 ${MONTHS[m-1]} ${d}, ${y}`;
  };

  const sp = sel.split('-');
  const selDisplay = `${MONTHS[parseInt(sp[1])-1]} ${parseInt(sp[2])}, ${sp[0]}`;
  const cells = [...Array(fd).fill(null), ...Array.from({length:dim},(_,i)=>i+1)];
  const totalNotes = Object.values(notes).reduce((a,v) => a + (Array.isArray(v) ? v.length : 0), 0);
  const genCount = (notes['general']||[]).length;
  const isSearching = query.trim().length > 0;

  return (
    <div style={{ minHeight:'100vh', background:'#0c0e1a', color:'#e2e8f0', fontFamily:"'Segoe UI',system-ui,sans-serif", padding:'20px 16px', display:'flex', flexDirection:'column', alignItems:'center' }}>
      <div style={{ width:'100%', maxWidth:940 }}>

        <div style={{ textAlign:'center', marginBottom:18 }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:10, background:'#1e2130', borderRadius:14, padding:'10px 22px', boxShadow:'0 0 30px #7c3aed22' }}>
            <span style={{ fontSize:22 }}>✦</span>
            <span style={{ fontSize:22, fontWeight:800, color:'#c4b5fd', letterSpacing:1 }}>NoteBoard</span>
          </div>
          <div style={{ display:'flex', justifyContent:'center', gap:20, marginTop:8 }}>
            <span style={{ fontSize:12, color:'#475569' }}>📝 {totalNotes} total notes</span>
            {saved && <span style={{ fontSize:12, color:'#4ade80' }}>✓ Saved</span>}
          </div>
        </div>

        <div style={{ position:'relative', marginBottom:18 }}>
          <span style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', fontSize:16, color:'#475569', pointerEvents:'none' }}>🔍</span>
          <input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search all notes..."
            style={{ ...inp, paddingLeft:40, paddingRight: query ? 36 : 14, borderRadius:12, fontSize:14, background:'#1e2130', border:'1px solid #2d3148' }}
          />
          {query && (
            <button onClick={() => setQuery('')} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#475569', cursor:'pointer', fontSize:18, lineHeight:1 }}>×</button>
          )}
        </div>

        {isSearching && (
          <div style={{ background:'#1e2130', borderRadius:14, padding:16, marginBottom:18, boxShadow:'0 4px 24px #0008' }}>
            <div style={{ fontSize:12, color:'#475569', marginBottom:12, fontWeight:600 }}>
              {searchResults.length === 0 ? 'No results found' : `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} for "${query}"`}
            </div>
            {searchResults.length === 0 && (
              <div style={{ textAlign:'center', color:'#2d3148', fontSize:13, padding:'12px 0' }}>Try different keywords.</div>
            )}
            <div style={{ display:'flex', flexDirection:'column', gap:10, maxHeight:340, overflowY:'auto' }}>
              {searchResults.map(note => (
                <div key={`${note.dateKey}-${note.id}`}
                  onClick={() => jumpToNote(note.dateKey)}
                  style={{ background:'#16182a', borderRadius:10, padding:'11px 14px', borderLeft:'3px solid #7c3aed', cursor:'pointer', transition:'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background='#1e2040'}
                  onMouseLeave={e => e.currentTarget.style.background='#16182a'}
                >
                  <div style={{ fontSize:11, color:'#7c3aed', fontWeight:600, marginBottom:5 }}>{formatDateLabel(note.dateKey)}</div>
                  {note.title && <div style={{ fontWeight:700, fontSize:14, color:'#e2e8f0', marginBottom: note.body ? 4 : 0 }}>{highlight(note.title, query.trim())}</div>}
                  {note.body && <div style={{ fontSize:13, color:'#64748b', lineHeight:1.55, whiteSpace:'pre-wrap' }}>{highlight(note.body, query.trim())}</div>}
                  <div style={{ fontSize:11, color:'#334155', marginTop:6 }}>Click to open →</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isSearching && (
          <div style={{ display:'flex', gap:18, alignItems:'flex-start', flexWrap:'wrap' }}>

            <div style={{ flex:'1 1 270px', background:'#1e2130', borderRadius:16, padding:18, boxShadow:'0 4px 24px #0008' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                <button onClick={prevM} style={{ background:'#1a1d2e', border:'1px solid #2d3148', color:'#a78bfa', borderRadius:8, width:32, height:32, cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>‹</button>
                <span style={{ fontWeight:700, fontSize:15, color:'#c4b5fd' }}>{MONTHS[vm]} {vy}</span>
                <button onClick={nextM} style={{ background:'#1a1d2e', border:'1px solid #2d3148', color:'#a78bfa', borderRadius:8, width:32, height:32, cursor:'pointer', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>›</button>
              </div>

              <button onClick={jumpToday}
                style={{ width:'100%', background:'#2d1f50', border:'1px solid #4c1d95', color:'#c4b5fd', borderRadius:9, padding:'7px 0', cursor:'pointer', fontWeight:700, fontSize:13, marginBottom:14, letterSpacing:0.3, transition:'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background='#3b1f6e'}
                onMouseLeave={e => e.currentTarget.style.background='#2d1f50'}
              >
                ⬤ Jump to Today
              </button>

              <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:2, marginBottom:6 }}>
                {DAYS.map(d => <div key={d} style={{ textAlign:'center', fontSize:10, color:'#3d4466', fontWeight:700, letterSpacing:0.5 }}>{d}</div>)}
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3 }}>
                {cells.map((day, i) => {
                  if (!day) return <div key={`e${i}`} />;
                  const k = fmt(vy, vm, day);
                  const isSel = k === sel;
                  const isT = k === todayKey;
                  const hasDot = (notes[k]||[]).length > 0;
                  return (
                    <div key={k} onClick={() => { setSel(k); setTab('day'); setEditId(null); }}
                      style={{
                        textAlign:'center', padding:'7px 2px', borderRadius:8, cursor:'pointer', fontSize:13,
                        background: isSel ? '#7c3aed' : isT ? '#2d1f50' : 'transparent',
                        color: isSel ? '#fff' : isT ? '#a78bfa' : '#94a3b8',
                        fontWeight: isT||isSel ? 700 : 400,
                        outline: isT && !isSel ? '1px solid #4c1d95' : 'none',
                      }}>
                      {day}
                      {hasDot && <div style={{ width:4, height:4, borderRadius:'50%', background: isSel ? '#ddd6fe' : '#7c3aed', margin:'2px auto 0' }} />}
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop:14, paddingTop:12, borderTop:'1px solid #2d3148', display:'flex', gap:14, flexWrap:'wrap' }}>
                <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'#475569' }}>
                  <div style={{ width:8, height:8, background:'#7c3aed', borderRadius:'50%' }} /> Has notes
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'#475569' }}>
                  <div style={{ width:8, height:8, background:'#2d1f50', borderRadius:2, outline:'1px solid #4c1d95' }} /> Today
                </div>
              </div>
            </div>

            <div style={{ flex:'2 1 340px', background:'#1e2130', borderRadius:16, padding:18, display:'flex', flexDirection:'column', gap:14, boxShadow:'0 4px 24px #0008' }}>

              <div style={{ display:'flex', gap:8, borderBottom:'1px solid #2d3148', paddingBottom:10 }}>
                <button onClick={() => { setTab('day'); setEditId(null); }}
                  style={{ background: tab==='day' ? '#2d1f50' : 'transparent', border: tab==='day' ? '1px solid #4c1d95' : '1px solid transparent', color: tab==='day' ? '#c4b5fd' : '#475569', cursor:'pointer', fontSize:12, padding:'5px 12px', borderRadius:8, fontWeight:600, flexShrink:0 }}>
                  📅 {selDisplay}
                </button>
                <button onClick={() => { setTab('general'); setEditId(null); }}
                  style={{ background: tab==='general' ? '#2d1f50' : 'transparent', border: tab==='general' ? '1px solid #4c1d95' : '1px solid transparent', color: tab==='general' ? '#c4b5fd' : '#475569', cursor:'pointer', fontSize:12, padding:'5px 12px', borderRadius:8, fontWeight:600, flexShrink:0 }}>
                  📋 General {genCount > 0 ? `(${genCount})` : ''}
                </button>
              </div>

              <div style={{ maxHeight:300, overflowY:'auto', display:'flex', flexDirection:'column', gap:10, paddingRight:4 }}>
                {cur.length === 0 && (
                  <div style={{ color:'#2d3148', fontSize:14, textAlign:'center', marginTop:36, userSelect:'none' }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>📄</div>
                    No notes here yet.<br />
                    <span style={{ fontSize:12 }}>Add one below to get started.</span>
                  </div>
                )}
                {cur.map(note => (
                  <div key={note.id} style={{ background:'#16182a', borderRadius:10, padding:'12px 14px', borderLeft:'3px solid #7c3aed' }}>
                    {editId === note.id ? (
                      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                        <input value={eTitle} onChange={e=>setETitle(e.target.value)} style={inp} placeholder="Title" />
                        <textarea value={eBody} onChange={e=>setEBody(e.target.value)} style={{ ...inp, minHeight:70, resize:'vertical' }} placeholder="Note body..." />
                        <div style={{ display:'flex', gap:8 }}>
                          <button onClick={saveEdit} style={{ background:'#7c3aed', color:'#fff', border:'none', borderRadius:7, padding:'6px 16px', cursor:'pointer', fontWeight:700, fontSize:13 }}>Save</button>
                          <button onClick={()=>setEditId(null)} style={{ background:'#2d3148', color:'#94a3b8', border:'none', borderRadius:7, padding:'6px 14px', cursor:'pointer', fontSize:13 }}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {note.title && <div style={{ fontWeight:700, fontSize:14, color:'#e2e8f0', marginBottom: note.body ? 5 : 0 }}>{note.title}</div>}
                        {note.body && <div style={{ fontSize:13, color:'#64748b', whiteSpace:'pre-wrap', lineHeight:1.65 }}>{note.body}</div>}
                        <div style={{ display:'flex', gap:12, marginTop:9 }}>
                          <button onClick={()=>{ setEditId(note.id); setETitle(note.title); setEBody(note.body); }} style={{ background:'none', border:'none', color:'#a78bfa', cursor:'pointer', fontSize:12, padding:0, fontWeight:600 }}>Edit</button>
                          <button onClick={()=>delNote(note.id)} style={{ background:'none', border:'none', color:'#f87171', cursor:'pointer', fontSize:12, padding:0, fontWeight:600 }}>Delete</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ borderTop:'1px solid #2d3148', paddingTop:14, display:'flex', flexDirection:'column', gap:8 }}>
                <input value={nTitle} onChange={e=>setNTitle(e.target.value)} placeholder="Note title (optional)" style={inp} />
                <textarea
                  value={nBody}
                  onChange={e=>setNBody(e.target.value)}
                  placeholder="Write your note here..."
                  onKeyDown={e=>{ if(e.key==='Enter'&&e.ctrlKey) addNote(); }}
                  style={{ ...inp, minHeight:82, resize:'vertical', lineHeight:1.6 }}
                />
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:11, color:'#2d3148' }}>Ctrl + Enter to add quickly</span>
                  <button onClick={addNote}
                    style={{ background:'linear-gradient(135deg,#7c3aed,#5b21b6)', color:'#fff', border:'none', borderRadius:9, padding:'9px 22px', cursor:'pointer', fontWeight:700, fontSize:14, boxShadow:'0 2px 12px #7c3aed44', letterSpacing:0.3 }}>
                    + Add Note
                  </button>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}