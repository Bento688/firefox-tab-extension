import { type PointerEvent, useRef } from 'react';

import type { Size } from '#lib/settings';
import { cn } from '#lib/utils';

// x and y tell which way the mouse has to move to make the overlay bigger.
const HANDLES = [
  { x: -1, y: 0, className: 'inset-y-0 -left-1.5 w-3 cursor-ew-resize' },
  { x: 1, y: 0, className: 'inset-y-0 -right-1.5 w-3 cursor-ew-resize' },
  { x: 0, y: -1, className: 'inset-x-0 -top-1.5 h-3 cursor-ns-resize' },
  { x: 0, y: 1, className: 'inset-x-0 -bottom-1.5 h-3 cursor-ns-resize' },
  { x: -1, y: -1, className: '-top-1.5 -left-1.5 size-4 cursor-nwse-resize' },
  { x: 1, y: -1, className: '-top-1.5 -right-1.5 size-4 cursor-nesw-resize' },
  { x: -1, y: 1, className: '-bottom-1.5 -left-1.5 size-4 cursor-nesw-resize' },
  { x: 1, y: 1, className: '-right-1.5 -bottom-1.5 size-4 cursor-nwse-resize' },
];

type ResizeHandlesProps = {
  getSize: () => Size;
  onResize: (size: Size) => void;
};

/**
 * Invisible strips along the edges of the overlay, to drag it to another size.
 * They reach outside the edge, because a click there would close the overlay.
 */
const ResizeHandles = ({ getSize, onResize }: ResizeHandlesProps) => {
  const drag = useRef<{ x: number; y: number; size: Size } | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, size: getSize() };
  }

  return HANDLES.map(({ x, y, className }) => (
    <div
      key={className}
      className={cn('absolute touch-none', className)}
      // Keeps the focus in the search.
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        onResize({
          // The overlay is centered, so it grows on opposite sides at once.
          width: start.size.width + 2 * x * (event.clientX - start.x),
          height: start.size.height + 2 * y * (event.clientY - start.y),
        });
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    />
  ));
};

export default ResizeHandles;
