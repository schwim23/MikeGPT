import { useState } from 'react';

function groupByDate(conversations) {
  const now = Date.now();
  const DAY = 86400000;
  const groups = { Today: [], Yesterday: [], 'Last 7 days': [], Older: [] };
  for (const conv of conversations) {
    const age = now - conv.createdAt;
    if (age < DAY) groups.Today.push(conv);
    else if (age < 2 * DAY) groups.Yesterday.push(conv);
    else if (age < 7 * DAY) groups['Last 7 days'].push(conv);
    else groups.Older.push(conv);
  }
  return groups;
}

export default function Sidebar({ conversations, activeId, onSelect, onNew, onDelete }) {
  const [hoveredId, setHoveredId] = useState(null);
  const groups = groupByDate(conversations);

  return (
    <div
      className="w-64 flex-shrink-0 flex flex-col h-full select-none"
      style={{ backgroundColor: '#171717', borderRight: '1px solid #2f2f2f' }}
    >
      {/* New chat button */}
      <div className="p-2 pt-3">
        <button
          onClick={onNew}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#ececec] transition-colors"
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#212121')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M8 2v12M2 8h12" />
          </svg>
          New chat
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-2 py-1">
        {Object.entries(groups).map(([label, convs]) => {
          if (convs.length === 0) return null;
          return (
            <div key={label} className="mb-2">
              <div className="px-3 py-1 text-xs font-medium text-[#6b6b6b]">{label}</div>
              {convs.map(conv => (
                <div
                  key={conv.id}
                  onMouseEnter={() => setHoveredId(conv.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelect(conv.id)}
                  className="flex items-center px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors"
                  style={{
                    backgroundColor:
                      conv.id === activeId
                        ? '#2f2f2f'
                        : hoveredId === conv.id
                        ? '#1f1f1f'
                        : 'transparent',
                    color: '#ececec',
                  }}
                >
                  <span className="flex-1 truncate">{conv.title}</span>
                  {hoveredId === conv.id && (
                    <button
                      onClick={e => { e.stopPropagation(); onDelete(conv.id); }}
                      className="flex-shrink-0 p-0.5 rounded text-[#9a9a9a] hover:text-[#ececec] transition-colors ml-1"
                      title="Delete"
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 3.5h10M5.5 3.5V2.5h3v1M5 3.5v7a.5.5 0 00.5.5h3a.5.5 0 00.5-.5v-7" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="p-3" style={{ borderTop: '1px solid #2f2f2f' }}>
        <div className="flex items-center gap-2 px-3 py-1.5">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ backgroundColor: '#19c37d', color: '#000' }}
          >
            M
          </div>
          <span className="text-sm text-[#9a9a9a]">MikeGPT</span>
        </div>
      </div>
    </div>
  );
}
