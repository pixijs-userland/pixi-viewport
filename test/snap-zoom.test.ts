import { describe, expect, it } from 'vitest';
import { createViewport, frames } from './helpers';

describe('snapZoom() with time: 0 and removeOnComplete', () =>
{
    it('sets the zoom once and leaves no plugin behind', () =>
    {
        const { viewport } = createViewport();

        viewport.snapZoom({ width: 400, time: 0, removeOnComplete: true });
        expect(viewport.scale.x).toBe(2);
        expect(viewport.plugins.get('snap-zoom')).toBeUndefined();

        viewport.setZoom(1);
        frames(viewport, 100);
        expect(viewport.scale.x).toBe(1);
    });
});
