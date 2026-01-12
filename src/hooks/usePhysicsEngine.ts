import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { CONFIG } from '@/constants/config';
import { drawGrid, drawVelocityArrows, drawGoalZone } from '@/lib/engine/renderer';

export function usePhysicsEngine(containerRef: React.RefObject<HTMLDivElement>) {
  const engineRef = useRef<Matter.Engine | null>(null);
  const renderRef = useRef<Matter.Render | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create engine
    const engine = Matter.Engine.create();
    engine.world.gravity.y = 1;
    (engine.timing as any).timeScale = 0.5;

    // Create renderer
    const render = Matter.Render.create({
      element: containerRef.current,
      engine: engine,
      options: {
        width: CONFIG.width,
        height: CONFIG.height,
        wireframes: false,
        background: CONFIG.colors.background,
        pixelRatio: window.devicePixelRatio,
        showAngleIndicator: false,
      },
    });

    // Custom rendering (grid, arrows, goal zone)
    Matter.Events.on(render, 'afterRender', () => {
      const context = render.context;
      drawGrid(context, render.options.width!, render.options.height!);
      drawVelocityArrows(context, engine.world);
      drawGoalZone(context, engine.world);
    });

    // Create runner
    const runner = Matter.Runner.create({ isFixed: true, delta: 1000 / 60 });

    // Start render (but don't start runner yet)
    Matter.Render.run(render);

    // Setup canvas styling
    const canvas = render.canvas;
    canvas.style.border = '3px solid black';
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = '100%';
    canvas.style.objectFit = 'contain';

    // Store refs
    engineRef.current = engine;
    renderRef.current = render;
    runnerRef.current = runner;
    setIsReady(true);

    // Cleanup
    return () => {
      Matter.Render.stop(render);
      if (runnerRef.current) {
        Matter.Runner.stop(runnerRef.current);
      }
      Matter.Engine.clear(engine);
      render.canvas.remove();
    };
  }, [containerRef]);

  return {
    engine: engineRef.current,
    render: renderRef.current,
    runner: runnerRef.current,
    isReady,
  };
}
