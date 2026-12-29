import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AppIcon } from '../../../components/Icon';
import { getAllApps } from '../../apps';
import { SETTINGS_REGISTRY } from './searchRegistry';
import { searchSystem } from './search.utils';
import type { SearchResult } from './search.types';

type Scope = 'all' | 'app' | 'setting';

const SCOPES: { id: Scope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'app', label: 'Applications' },
  { id: 'setting', label: 'Settings' },
];

export interface SearchPanelHandle {
  /** Handle a key of the search field; the field keeps the focus. */
  handleKey: (e: React.KeyboardEvent) => void;
}

interface SearchPanelProps {
  query: string;
  openWindow: (appId: string, args?: Record<string, unknown>) => void;
  onClose: () => void;
}

/** Without a query: everything there is. */
function listAll(openWindow: SearchPanelProps['openWindow']): SearchResult[] {
  return [
    ...getAllApps().map(app => ({
      id: app.id, type: 'app' as const, title: app.name, subtitle: app.description, icon: app.icon,
      path: ['Applications', app.name], action: () => openWindow(app.id),
    })),
    ...SETTINGS_REGISTRY.map(s => ({
      id: s.id, type: 'setting' as const, title: s.title, subtitle: s.description, icon: s.icon,
      path: ['Settings', s.title], action: () => openWindow('settings', { page: s.page }),
    })),
  ];
}

const SearchPanel = React.forwardRef<SearchPanelHandle, SearchPanelProps>(({ query, openWindow, onClose }, ref) => {
  const [scope, setScope] = useState<Scope>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const found = query.trim() ? searchSystem(query, openWindow) : listAll(openWindow);
    return scope === 'all' ? found : found.filter(r => r.type === scope);
  }, [query, scope, openWindow]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, scope]);

  useEffect(() => {
    listRef.current?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const run = (result?: SearchResult) => {
    if (!result) return;
    onClose();
    result.action();
  };

  useImperativeHandle(ref, () => ({
    handleKey: e => {
      if (e.key === 'ArrowDown') setSelectedIndex(i => Math.max(0, Math.min(i + 1, results.length - 1)));
      else if (e.key === 'ArrowUp') setSelectedIndex(i => Math.max(i - 1, 0));
      else if (e.key === 'Enter') run(results[selectedIndex]);
      else if (e.key === 'Tab') {
        const at = SCOPES.findIndex(s => s.id === scope);
        setScope(SCOPES[(at + (e.shiftKey ? SCOPES.length - 1 : 1)) % SCOPES.length].id);
      } else return;
      e.preventDefault();
    },
  }));

  const selected = results[selectedIndex] as SearchResult | undefined;

  return (
    // The search field keeps the focus while the panel is used with the mouse.
    <div className="de-search-panel" onMouseDown={e => e.preventDefault()}>
      <div className="de-search-head" role="tablist" aria-label="Search in">
        {SCOPES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scope === id}
            className={scope === id ? 'is-active' : ''}
            onClick={() => setScope(id)}
          >
            {label}
          </button>
        ))}
        <span className="de-search-count">Results: {results.length}</span>
      </div>

      <div className="de-search-body">
        <div id="os-search-results" className="de-search-results" ref={listRef} role="listbox" aria-label="Results">
          {results.map((result, index) => (
            <div
              key={`${result.type}-${result.id}`}
              className={`de-search-result ${index === selectedIndex ? 'is-selected' : ''}`}
              role="option"
              aria-selected={index === selectedIndex}
              onClick={() => run(result)}
              onMouseMove={() => setSelectedIndex(index)}
            >
              <AppIcon icon={result.icon} size={17} />
              <span>{result.title}</span>
            </div>
          ))}
          {results.length === 0 && (
            <div className="de-search-empty">
              <strong>No results found</strong>
              Try searching for an app or setting
            </div>
          )}
        </div>

        <div className="de-search-preview">
          {selected && (
            <>
              <div className="de-search-tile"><AppIcon icon={selected.icon} size={44} /></div>
              <h3>{selected.title}</h3>
              <p>{selected.type === 'app' ? 'Application' : 'Setting'}</p>
              <p>{selected.subtitle}</p>
              <button type="button" className="de-button is-primary" onClick={() => run(selected)}>Open</button>
            </>
          )}
        </div>
      </div>

      <div className="de-search-foot">{selected?.path.join('  ›  ')}</div>
    </div>
  );
});

SearchPanel.displayName = 'SearchPanel';

export default SearchPanel;
