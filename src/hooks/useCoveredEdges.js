import { useEffect } from 'react';

/**
 * The canvas lies behind the whole page. Reports how much of it, in pixels from each edge, is
 * outside the free part of the `stage`: the part that the panels at its sides do not cover. In the
 * narrow layout they stand below the stage and cover nothing.
 */
export function useCoveredEdges({ canvas, stage, left, right, onChange }) {
  useEffect(() => {
    const measure = () => {
      const whole = canvas.current.getBoundingClientRect();
      const area = stage.current.getBoundingClientRect();
      const covers = (panel) => {
        const box = panel.current?.getBoundingClientRect();
        return box?.width && box.top < area.bottom - 1 && box.bottom > area.top + 1 ? box : null;
      };
      const [before, after] = [covers(left), covers(right)];
      onChange({
        left: (before ? before.right : area.left) - whole.left,
        right: whole.right - (after ? after.left : area.right),
        // The canvas stays where it is while the page scrolls.
        top: area.top + window.scrollY - whole.top + 18,
        // Room for the button under the model.
        bottom: whole.bottom - area.bottom - window.scrollY + 78,
      });
    };
    // A hidden panel has no size, so opening and closing it is reported as well.
    const observer = new ResizeObserver(measure);
    [canvas, stage, left, right].forEach((ref) => ref.current && observer.observe(ref.current));
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [canvas, left, onChange, right, stage]);
}
