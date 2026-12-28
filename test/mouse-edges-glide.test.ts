import { describe, expect, it } from 'vitest';
import { createViewport, frames, pointer } from './helpers';

describe('mouseEdges() with decelerate()', () =>
{
    it.each([false, true])('glides on the way it was scrolling (reverse: %s)', (reverse) =>
    {
        const { viewport } = createViewport();

        viewport.decelerate().mouseEdges({ distance: 50, reverse });
        viewport.input.move(pointer(10, 300, { buttons: 0 }));

        const start = viewport.x;

        frames(viewport, 3);

        const scrolled = viewport.x;

        viewport.input.move(pointer(400, 300, { buttons: 0 }));
        frames(viewport, 3);

        expect(Math.sign(viewport.x - scrolled)).toBe(Math.sign(scrolled - start));
    });
});
