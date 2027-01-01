import { describe, expect, it, vi } from 'vitest';
import { createViewport, frames, pointer, SCREEN_HEIGHT, SCREEN_WIDTH } from './helpers';

import type { Viewport } from '../src/index';

const FRAME = 1000 / 60;

function hover(viewport: Viewport, x: number, y: number, buttons = 0): void
{
    viewport.input.move(pointer(x, y, { buttons }));
}

describe('EdgeScroll', () =>
{
    it('scrolls toward the edge at speed screen pixels per second', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20, speed: 600 });
        viewport.moveCenter(1000, 1000);
        hover(viewport, SCREEN_WIDTH - 5, 300);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1600);
        expect(viewport.center.y).toBeCloseTo(1000);

        hover(viewport, 5, 5);
        frames(viewport, 1, 500);
        expect(viewport.center.x).toBeCloseTo(1300);
        expect(viewport.center.y).toBeCloseTo(700);
    });

    it('scrolls the same distance on screen at any zoom', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20, speed: 600 });
        viewport.setZoom(2);
        viewport.moveCenter(1000, 1000);
        hover(viewport, SCREEN_WIDTH - 5, 300);
        frames(viewport, 1, 1000);

        // 600 screen pixels at scale 2 is 300 world pixels
        expect(viewport.center.x).toBeCloseTo(1300);
    });

    it('scrolls the same distance at any frame rate', () =>
    {
        const a = createViewport().viewport;
        const b = createViewport().viewport;

        for (const viewport of [a, b])
        {
            viewport.edgeScroll({ distance: 20 });
            hover(viewport, SCREEN_WIDTH - 5, 300);
        }
        frames(a, 60, FRAME);
        frames(b, 30, FRAME * 2);
        expect(a.center.x).toBeCloseTo(b.center.x);
    });

    it('uses separate insets for each side', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ left: 50, speed: 600 });
        viewport.moveCenter(1000, 1000);
        hover(viewport, SCREEN_WIDTH - 5, SCREEN_HEIGHT - 5);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1000);

        hover(viewport, 40, 300);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(400);
    });

    it('scrolls toward the pointer outside a radius', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ radius: 100, speed: 600 });
        viewport.moveCenter(1000, 1000);
        hover(viewport, (SCREEN_WIDTH / 2) + 50, SCREEN_HEIGHT / 2);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1000);

        hover(viewport, (SCREEN_WIDTH / 2) + 200, SCREEN_HEIGHT / 2);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1600);
        expect(viewport.center.y).toBeCloseTo(1000);
    });

    it('reverses', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20, speed: 600, reverse: true });
        viewport.moveCenter(1000, 1000);
        hover(viewport, SCREEN_WIDTH - 5, 300);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(400);
    });

    it('emits edge-scroll-start and edge-scroll-end', () =>
    {
        const { viewport } = createViewport();
        const start = vi.fn();
        const end = vi.fn();
        const moved = vi.fn();

        viewport.on('edge-scroll-start', start);
        viewport.on('edge-scroll-end', end);
        viewport.on('moved', moved);
        viewport.edgeScroll({ distance: 20 });

        hover(viewport, 5, 300);
        frames(viewport, 3);
        hover(viewport, 400, 300);
        frames(viewport, 3);

        expect(start).toHaveBeenCalledTimes(1);
        expect(end).toHaveBeenCalledTimes(1);
        expect(moved).toHaveBeenCalledWith(expect.objectContaining({ type: 'edge-scroll' }));
    });

    it('emits edge-scroll-end when removed or paused while scrolling', () =>
    {
        const { viewport } = createViewport();
        const end = vi.fn();

        viewport.on('edge-scroll-end', end);
        viewport.edgeScroll({ distance: 20 });
        hover(viewport, 5, 300);
        frames(viewport);
        viewport.plugins.pause('edge-scroll');
        expect(end).toHaveBeenCalledTimes(1);

        viewport.plugins.resume('edge-scroll');
        hover(viewport, 5, 300);
        frames(viewport);
        viewport.plugins.remove('edge-scroll');
        expect(end).toHaveBeenCalledTimes(2);
    });

    it('measures the radius from the center of the viewport on screen', () =>
    {
        const { viewport, stage } = createViewport();

        // the viewport is drawn 200px to the right, so its center on screen is x = 600
        stage.position.set(200, 0);
        viewport.edgeScroll({ radius: 100, speed: 600 });
        viewport.moveCenter(1000, 1000);
        hover(viewport, 650, SCREEN_HEIGHT / 2);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1000);

        hover(viewport, 800, SCREEN_HEIGHT / 2);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1600);
    });

    it('ignores the pointer while a button is pressed unless allowButtons is set', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20 });
        hover(viewport, 5, 300, 1);
        frames(viewport, 1, 1000);
        expect(viewport.x).toBe(0);

        viewport.edgeScroll({ distance: 20, allowButtons: true });
        hover(viewport, 5, 300, 1);
        frames(viewport, 1, 1000);
        expect(viewport.x).not.toBe(0);
    });

    it('hands its speed to decelerate when it stops', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20, speed: 600 }).decelerate();
        hover(viewport, SCREEN_WIDTH - 5, 300);
        frames(viewport);
        hover(viewport, 400, 300);

        // scrolling right moves the viewport container left at 600 px/s, which is 0.6 px/ms
        expect(viewport.plugins.get('decelerate')!.x).toBeCloseTo(-0.6);
    });

    it('does not hand off with noDecelerate', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20, noDecelerate: true }).decelerate();
        hover(viewport, SCREEN_WIDTH - 5, 300);
        frames(viewport);
        hover(viewport, 400, 300);
        expect(viewport.plugins.get('decelerate')!.isActive()).toBe(false);
    });

    it('stops when the pointer is released or leaves', () =>
    {
        const { viewport } = createViewport();

        viewport.edgeScroll({ distance: 20 });
        hover(viewport, 5, 300);
        viewport.input.up(pointer(5, 300));
        frames(viewport, 1, 1000);
        expect(viewport.x).toBe(0);
    });
});

describe('hit area while scrolling', () =>
{
    // pixi hit-tests against the last frame it drew, which is from before this update if it renders first
    it.each(['edgeScroll', 'mouseEdges'] as const)('keeps a pointer at the edge in the viewport (%s, reversed)', (method) =>
    {
        for (const screenX of [0, SCREEN_WIDTH - 1])
        {
            const { viewport } = createViewport();

            viewport[method]({ distance: 20, reverse: true });
            viewport.moveCenter(1000, 1000);
            frames(viewport, 2);
            hover(viewport, screenX, 300);

            const drawn = viewport.toWorld(screenX, 300);
            const x = viewport.x;

            frames(viewport);
            expect(viewport.x).not.toBe(x);
            expect(viewport.hitArea!.contains(drawn.x, drawn.y)).toBe(true);

            const updated = viewport.toWorld(screenX, 300);

            expect(viewport.hitArea!.contains(updated.x, updated.y)).toBe(true);
        }
    });

    it('is the visible world once the viewport stops', () =>
    {
        const { viewport } = createViewport();

        viewport.moveCenter(1000, 1000);
        frames(viewport, 2);
        expect(viewport.hitArea).toMatchObject(viewport.getVisibleBounds());
    });
});

describe('MouseEdges (deprecated)', () =>
{
    it('keeps its documented speed: speed * speed * 0.06 world pixels per update', () =>
    {
        const { viewport } = createViewport();

        viewport.mouseEdges({ distance: 20, speed: 8 });
        viewport.moveCenter(1000, 1000);
        hover(viewport, 5, 300);
        frames(viewport, 1, 1000);
        expect(viewport.center.x).toBeCloseTo(1000 - (8 * 8 * 0.06));
    });

    it('emits mouse-edge-end when removed while scrolling', () =>
    {
        const { viewport } = createViewport();
        const end = vi.fn();

        viewport.on('mouse-edge-end', end);
        viewport.mouseEdges({ distance: 20 });
        hover(viewport, 5, 300);
        frames(viewport);
        viewport.plugins.remove('mouse-edges');
        expect(end).toHaveBeenCalledTimes(1);
    });

    it('emits mouse-edge-start and mouse-edge-end (#416)', () =>
    {
        const { viewport } = createViewport();
        const start = vi.fn();
        const end = vi.fn();

        viewport.on('mouse-edge-start', start);
        viewport.on('mouse-edge-end', end);
        viewport.mouseEdges({ distance: 20 });
        hover(viewport, 5, 300);
        frames(viewport, 2);
        hover(viewport, 400, 300);
        frames(viewport, 2);
        expect(start).toHaveBeenCalledTimes(1);
        expect(end).toHaveBeenCalledTimes(1);
    });
});
