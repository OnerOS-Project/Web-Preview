import React, { useRef, useEffect, useState, useCallback } from 'react';
import interact from 'interactjs';
import type { WindowBounds, WindowLayoutMode, WindowProps } from './window.types';
import { WINDOW_CLASSES, WINDOW_DEFAULTS } from './window.constants';
import { clampBounds, getSnapBounds, getSnapMode, isMobile } from '../workArea';
import WindowHeader from './WindowHeader';
import WindowContent from './WindowContent';

const SNAP_PREVIEW_DELAY = 150;

/** Text fields use Ctrl+Arrow to move by words. */
const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Frames swallow pointer events, which would stop a drag that crosses them. */
const setFramesInteractive = (interactive: boolean) => {
  document.querySelectorAll<HTMLElement>('.window iframe, .window embed').forEach(frame => {
    frame.style.pointerEvents = interactive ? '' : 'none';
  });
};

const Window: React.FC<WindowProps> = props => {
  const { windowData, rect, isActive, isHidden, onClose, onFocus, onMinimize, onSnap } = props;
  const { id, layoutMode } = windowData;
  const windowRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const [isOpening, setIsOpening] = useState(true);
  const [snapPreview, setSnapPreview] = useState<WindowLayoutMode | null>(null);

  // The listeners below are bound once; a re-render must not interrupt a drag.
  const latest = useRef(props);
  latest.current = props;

  const isMaximized = layoutMode === 'maximized';

  useEffect(() => {
    const timer = setTimeout(() => setIsOpening(false), 200);
    return () => clearTimeout(timer);
  }, []);

  // Keyboard input follows the active window, unless a field in it has the focus.
  useEffect(() => {
    if (isActive && !isHidden && !windowRef.current?.contains(document.activeElement)) {
      windowRef.current?.focus({ preventScroll: true });
    }
  }, [isActive, isHidden]);

  useEffect(() => {
    const element = windowRef.current;
    const handle = handleRef.current;
    if (!element || !handle) return;

    // During a drag the element is moved directly and React only gets the result.
    let current: WindowBounds = latest.current.rect;
    let origin: WindowBounds = current;
    let snapTarget: WindowLayoutMode | null = null;
    let previewTimer: ReturnType<typeof setTimeout> | undefined;

    const show = (bounds: WindowBounds) => {
      current = bounds;
      element.style.left = `${bounds.left}px`;
      element.style.top = `${bounds.top}px`;
      element.style.width = `${bounds.width}px`;
      element.style.height = `${bounds.height}px`;
    };

    const start = () => {
      current = latest.current.rect;
      element.dataset.interacting = 'true';
      setFramesInteractive(false);
      latest.current.onFocus(id);
    };

    const finish = () => {
      delete element.dataset.interacting;
      setFramesInteractive(true);
    };

    const setTarget = (target: WindowLayoutMode | null) => {
      if (target === snapTarget) return;
      snapTarget = target;
      clearTimeout(previewTimer);
      if (target) previewTimer = setTimeout(() => setSnapPreview(target), SNAP_PREVIEW_DELAY);
      else setSnapPreview(null);
    };

    const resizable = interact(element)
      .resizable({ edges: { left: true, right: true, bottom: true }, ignoreFrom: '.draggable-window' })
      .on('resizestart', start)
      .on('resizemove', event => {
        const { windowData: win, workArea: area } = latest.current;
        const minW = win.minSize?.width || WINDOW_DEFAULTS.MIN_WIDTH;
        const minH = win.minSize?.height || WINDOW_DEFAULTS.MIN_HEIGHT;
        const right = current.left + current.width;
        const limit = (value: number, min: number, max: number) => Math.max(Math.min(min, max), Math.min(max, value));

        const height = limit(event.rect.height, minH, Math.min(win.maxSize?.height ?? Infinity, area.top + area.height - current.top));
        if (event.edges.left) {
          // The right edge stays where it is, also when the least width is reached.
          const width = limit(right - event.clientX, minW, Math.min(win.maxSize?.width ?? Infinity, right));
          show({ ...current, left: right - width, width, height });
        } else {
          const width = limit(event.rect.width, minW, Math.min(win.maxSize?.width ?? Infinity, window.innerWidth - current.left));
          show({ ...current, width, height });
        }
      })
      .on('resizeend', () => {
        finish();
        latest.current.onPlace(id, current);
      });

    const draggable = interact(handle)
      .draggable({ ignoreFrom: '.actions' })
      .on('dragstart', event => {
        const { windowData: win, rect: from, workArea: area } = latest.current;
        start();
        if (win.layoutMode !== 'floating') {
          // Back to the floating size, with the same part of the title bar under the pointer.
          const share = (event.clientX0 - from.left) / from.width;
          show(clampBounds({ ...win.bounds, left: event.clientX0 - share * win.bounds.width, top: from.top }, area));
          latest.current.onPlace(id, current);
        }
        origin = current;
      })
      .on('dragmove', event => {
        const { workArea: area } = latest.current;
        // Counted from where the drag began: a window that was held back at an edge
        // meets the pointer again at the same part of its title bar.
        show(clampBounds({
          ...origin,
          left: origin.left + event.clientX - event.clientX0,
          top: origin.top + event.clientY - event.clientY0,
        }, area));
        const canSnap = event.pointerType !== 'touch' && localStorage.getItem('os_snap_enabled') !== 'false';
        setTarget(canSnap ? getSnapMode(event.clientX, event.clientY, area) : null);
      })
      .on('dragend', () => {
        const target = snapTarget;
        setTarget(null);
        finish();
        latest.current.onPlace(id, current);
        if (target) latest.current.onSnap(id, target);
      });

    // On phones windows fill the screen.
    const updateEnabled = () => {
      const enabled = !isMobile();
      draggable.draggable({ enabled });
      resizable.resizable({ enabled: enabled && latest.current.windowData.layoutMode !== 'maximized' });
    };
    updateEnabled();
    element.addEventListener('pointerdown', updateEnabled, true);

    return () => {
      element.removeEventListener('pointerdown', updateEnabled, true);
      clearTimeout(previewTimer);
      if (element.dataset.interacting) finish();
      resizable.unset();
      draggable.unset();
    };
  }, [id]);

  const activate = useCallback(() => onFocus(id), [onFocus, id]);
  const close = useCallback(() => onClose(id), [onClose, id]);
  const toggleMaximize = useCallback(
    () => onSnap(id, isMaximized ? 'floating' : 'maximized'),
    [onSnap, id, isMaximized]
  );

  // Ctrl+Arrow keys for window snapping
  // Left/Right: snap left half / right half (toggle to floating)
  // Up: maximize, or restore from maximized
  // Down: left half -> left quarter -> minimize, maximized -> floating -> minimize
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!e.ctrlKey || e.altKey || isEditable(e.target)) return;

    switch (e.key) {
      case 'ArrowLeft':
        onSnap(id, layoutMode === 'left' ? 'floating' : 'left');
        break;
      case 'ArrowRight':
        onSnap(id, layoutMode === 'right' ? 'floating' : 'right');
        break;
      case 'ArrowUp':
        toggleMaximize();
        break;
      case 'ArrowDown':
        if (layoutMode === 'left') onSnap(id, 'left-quarter');
        else if (layoutMode === 'right') onSnap(id, 'right-quarter');
        else if (isMaximized) onSnap(id, 'floating');
        else onMinimize(id);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const preview = snapPreview && getSnapBounds(snapPreview, props.workArea);
  const classes = [
    WINDOW_CLASSES.WINDOW,
    isActive && WINDOW_CLASSES.ACTIVE,
    isMaximized && WINDOW_CLASSES.MAXIMIZED,
    layoutMode !== 'floating' && 'window--snapped',
    isOpening && 'window--opening',
    windowData.isClosing && 'window--closing',
  ].filter(Boolean).join(' ');

  return (
    <>
      {preview && <div className="window-snap-preview" style={{ ...preview, zIndex: windowData.zIndex }} />}

      <div
        id={id}
        className={classes}
        ref={windowRef}
        style={{ ...rect, zIndex: windowData.zIndex, display: isHidden ? 'none' : undefined }}
        onPointerDownCapture={isActive ? undefined : activate}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
        role="dialog"
        aria-label={windowData.title}
      >
        <div className={WINDOW_CLASSES.BORDER}>
          <div className="window-glass" aria-hidden="true" />
          <div ref={handleRef} style={{ position: 'relative', zIndex: 2, touchAction: 'none' }}>
            <WindowHeader
              title={windowData.title}
              icon={windowData.icon}
              isMaximized={isMaximized}
              externalUrl={windowData.externalUrl}
              onDoubleClick={toggleMaximize}
              onMinimize={() => onMinimize(id)}
              onMaximize={toggleMaximize}
              onClose={close}
            />
          </div>
          <WindowContent windowData={windowData} onFocus={activate} onClose={close} />
          {/* A frame does not report clicks, so it is covered until the window is active. */}
          {!isActive && windowData.type !== 'internal-component' && <div className="window-click-blocker" />}
        </div>
      </div>
    </>
  );
};

export default Window;
