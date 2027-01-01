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

    it.each(['mouseEdges', 'edgeScroll'] as const)('glides as far long after the last drag (%s)', (method) =>
    {
        const glide = (wait: number): number =>
        {
            const { viewport } = createViewport();

            viewport.decelerate()[method]({ distance: 50 });
            frames(viewport, wait);
            viewport.input.move(pointer(10, 300, { buttons: 0 }));
            frames(viewport, 10);
            viewport.input.move(pointer(400, 300, { buttons: 0 }));

            const scrolled = viewport.x;

            frames(viewport, 300);

            return viewport.x - scrolled;
        };

        expect(glide(0)).toBeGreaterThan(10);
        expect(glide(600)).toBeCloseTo(glide(0));
    });
});

describe('Decelerate.activate()', () =>
{
    it('leaves the other axis gliding as it was', () =>
    {
        const glideX = (activateY: boolean): number =>
        {
            const { viewport } = createViewport();
            const decelerate = viewport.decelerate().plugins.get('decelerate')!;

            decelerate.activate({ x: 1 });
            frames(viewport, 60);

            if (activateY)
            {
                decelerate.activate({ y: 1 });
            }

            const start = viewport.x;

            frames(viewport, 30);

            return viewport.x - start;
        };

        expect(glideX(true)).toBeCloseTo(glideX(false));
    });
});
