import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { CONFIG, pX, pY } from '@/constants/config';
import { useGameStore } from '@/store/gameStore';

interface LogEntry {
  message: string;
  type: 'info' | 'success' | 'warn' | 'error';
  timestamp: number;
}

interface DelayedEvent {
  delay: number;
  action: () => void;
  executed: boolean;
  name: string;
}

export default function PhysicsSandbox() {
  const setCurrentView = useGameStore((state) => state.setCurrentView);
  const canvasRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const renderRef = useRef<Matter.Render | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);

  const [currentTest, setCurrentTest] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [bodyCount, setBodyCount] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [_eventQueue, setEventQueue] = useState<DelayedEvent[]>([]);
  const startTimeRef = useRef(0);

  const log = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, { message, type, timestamp: time }]);
  };

  const clearLog = () => setLogs([]);

  const addEvent = (delaySeconds: number, action: () => void, name: string = '') => {
    setEventQueue(prev => [
      ...prev,
      {
        delay: delaySeconds * 1000,
        action,
        executed: false,
        name,
      },
    ]);
    log(`Event scheduled: ${name} in ${delaySeconds}s`, 'info');
  };

  // Initialize Matter.js engine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = Matter.Engine.create();
    engine.world.gravity.y = 1;
    engine.timing.timeScale = 0.5;

    const render = Matter.Render.create({
      element: canvasRef.current,
      engine: engine,
      options: {
        width: CONFIG.width,
        height: CONFIG.height,
        wireframes: false,
        background: '#ffffff',
        showVelocity: true,
        showAngleIndicator: true,
        pixelRatio: window.devicePixelRatio,
      },
    });

    // Grid overlay
    Matter.Events.on(render, 'afterRender', () => {
      const ctx = render.context;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.lineWidth = 1;
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.textAlign = 'center';

      for (let i = 0; i <= CONFIG.gridWidth; i++) {
        const x = (CONFIG.width * i) / CONFIG.gridWidth;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CONFIG.height);
        if (i > 0 && i < CONFIG.gridWidth) ctx.fillText(String(i), x, 15);
      }
      for (let i = 0; i <= CONFIG.gridHeight; i++) {
        const y = (CONFIG.height * i) / CONFIG.gridHeight;
        ctx.moveTo(0, y);
        ctx.lineTo(CONFIG.width, y);
        if (i > 0 && i < CONFIG.gridHeight) ctx.fillText(String(i), 15, y + 4);
      }
      ctx.stroke();
    });

    const runner = Matter.Runner.create({ isFixed: true, delta: 1000 / 60 });

    engineRef.current = engine;
    renderRef.current = render;
    runnerRef.current = runner;

    Matter.Render.run(render);

    return () => {
      Matter.Render.stop(render);
      Matter.Runner.stop(runner);
      Matter.Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  // Game loop
  useEffect(() => {
    if (!engineRef.current || !isPlaying) return;

    let frameCount = 0;

    const handleUpdate = () => {
      const currentTime = performance.now() - startTimeRef.current;
      setTime(currentTime);

      const allBodies = Matter.Composite.allBodies(engineRef.current!.world);
      setBodyCount(allBodies.length);

      // Log body positions every 60 frames (1 second)
      frameCount++;
      if (frameCount % 60 === 0 && allBodies.length > 0) {
        allBodies.forEach(body => {
          if (!body.isStatic) {
            const inBounds =
              body.position.x >= 0 &&
              body.position.x <= CONFIG.width &&
              body.position.y >= 0 &&
              body.position.y <= CONFIG.height;

            if (!inBounds) {
              log(
                `Body ${body.id} OUT OF BOUNDS: pos(${body.position.x.toFixed(0)}, ${body.position.y.toFixed(0)}) vel(${body.velocity.x.toFixed(1)}, ${body.velocity.y.toFixed(1)})`,
                'error'
              );
            }
          }
        });
      }

      // Process delayed events
      setEventQueue(prev => {
        const updated = [...prev];
        updated.forEach(e => {
          if (e.delay <= currentTime && !e.executed) {
            log(`Event executed: ${e.name}`, 'success');
            e.action();
            e.executed = true;
          }
        });
        return updated;
      });
    };

    Matter.Events.on(engineRef.current, 'beforeUpdate', handleUpdate);

    return () => {
      if (engineRef.current) {
        Matter.Events.off(engineRef.current, 'beforeUpdate', handleUpdate);
      }
    };
  }, [isPlaying]);

  const clearWorld = () => {
    if (!engineRef.current) return;
    Matter.Composite.clear(engineRef.current.world, false);
    setEventQueue([]);
    setTime(0);
    clearLog();
  };

  const runTest = () => {
    if (!currentTest || !engineRef.current || !runnerRef.current) return;

    clearWorld();
    TESTS[currentTest](engineRef.current.world, log, addEvent, engineRef.current);
    setIsPlaying(true);
    startTimeRef.current = performance.now();
    Matter.Runner.run(runnerRef.current, engineRef.current);
    log('Simulation started', 'success');
  };

  const resetTest = () => {
    if (!runnerRef.current || !engineRef.current) return;

    Matter.Runner.stop(runnerRef.current);
    setIsPlaying(false);
    clearWorld();
    setTime(0);
    setBodyCount(0);

    if (currentTest) {
      TESTS[currentTest](engineRef.current.world, log, addEvent, engineRef.current);
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Sidebar */}
      <div className="w-96 bg-gray-800 p-6 overflow-y-auto border-r-4 border-gray-700">
        <button
          onClick={() => setCurrentView('menu')}
          className="mb-4 text-sm text-white hover:text-red-400 transition"
        >
          ← Back to Menu
        </button>

        <h1 className="text-3xl font-bold mb-6 text-red-400">🔬 Physics Sandbox</h1>

        {/* Controls */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={runTest}
            className="flex-1 px-4 py-3 bg-green-500 text-black font-bold rounded hover:bg-green-400 transition"
          >
            ▶ RUN
          </button>
          <button
            onClick={resetTest}
            className="flex-1 px-4 py-3 bg-red-500 text-black font-bold rounded hover:bg-red-400 transition"
          >
            ↻ RESET
          </button>
        </div>

        {/* Test Categories */}
        <TestSection title="Basic Tests">
          <TestButton
            name="falling-ball"
            label="1. Falling Ball (gravity test)"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="velocity-ball"
            label="2. Ball with Initial Velocity"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="friction-compare"
            label="3. Friction Comparison"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="restitution-compare"
            label="4. Restitution Comparison"
            current={currentTest}
            onClick={setCurrentTest}
          />
        </TestSection>

        <TestSection title="Static to Dynamic">
          <TestButton
            name="static-to-dynamic"
            label="5. Static → Dynamic Transition"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="velocity-before-dynamic"
            label="6. Velocity Set Before Dynamic"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="velocity-after-dynamic"
            label="7. Velocity Set After Dynamic"
            current={currentTest}
            onClick={setCurrentTest}
          />
        </TestSection>

        <TestSection title="Projectile Patterns">
          <TestButton
            name="projectile-simple"
            label="8. Simple Circle Projectile"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="multiple-projectiles"
            label="9. Multiple Projectiles (Level 4)"
            current={currentTest}
            onClick={setCurrentTest}
          />
        </TestSection>

        <TestSection title="Advanced">
          <TestButton
            name="delayed-events"
            label="10. Delayed Events Queue"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="constraint-pendulum"
            label="11. Constraint (Pendulum)"
            current={currentTest}
            onClick={setCurrentTest}
          />
          <TestButton
            name="compound-body"
            label="12. Compound Body + Rotation"
            current={currentTest}
            onClick={setCurrentTest}
          />
        </TestSection>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col p-6">
        {/* Status Bar */}
        <div className="flex gap-5 mb-6 font-mono text-sm">
          <div className="bg-gray-800 px-4 py-2 rounded">
            Time: <span className="text-green-400">{(time / 1000).toFixed(2)}s</span>
          </div>
          <div className="bg-gray-800 px-4 py-2 rounded">
            Bodies: <span className="text-green-400">{bodyCount}</span>
          </div>
          <div className="bg-gray-800 px-4 py-2 rounded">
            Status: <span className="text-green-400">{isPlaying ? 'RUNNING' : 'READY'}</span>
          </div>
          <div className="bg-gray-800 px-4 py-2 rounded">
            Test: <span className="text-green-400">{currentTest || 'None'}</span>
          </div>
        </div>

        {/* Canvas */}
        <div
          ref={canvasRef}
          className="flex-1 bg-white rounded-lg overflow-hidden border-4 border-black shadow-neo"
        />

        {/* Log Panel */}
        <div className="mt-6 bg-black border-2 border-gray-700 rounded p-3 h-40 overflow-y-auto font-mono text-xs">
          {logs.map((entry, i) => (
            <div
              key={i}
              className={`py-1 border-b border-gray-800 ${
                entry.type === 'info'
                  ? 'text-blue-400'
                  : entry.type === 'success'
                  ? 'text-green-400'
                  : entry.type === 'warn'
                  ? 'text-yellow-400'
                  : 'text-red-400'
              }`}
            >
              [{(entry.timestamp / 1000).toFixed(2)}s] {entry.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Helper components
function TestSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-sm font-bold mb-2 bg-red-500 text-black px-3 py-2 rounded">{title}</h2>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function TestButton({
  name,
  label,
  current,
  onClick,
}: {
  name: string;
  label: string;
  current: string | null;
  onClick: (name: string) => void;
}) {
  return (
    <button
      onClick={() => onClick(name)}
      className={`w-full px-4 py-3 text-left rounded border-2 transition ${
        current === name
          ? 'bg-red-500 border-white text-black font-bold'
          : 'bg-gray-700 border-red-500 hover:bg-red-500 hover:text-black'
      }`}
    >
      {label}
    </button>
  );
}

// Test Definitions (ported from physics-sandbox.html)
type TestFunction = (
  world: Matter.World,
  log: (msg: string, type?: LogEntry['type']) => void,
  addEvent: (delay: number, action: () => void, name: string) => void,
  engine?: Matter.Engine
) => void;

const TESTS: Record<string, TestFunction> = {
  'falling-ball': (world, log) => {
    log('Test: Basic falling ball with gravity');
    const ball = Matter.Bodies.circle(pX(10), pY(2), 25, {
      restitution: 0.8,
      render: { fillStyle: '#60a5fa' },
    });
    Matter.World.add(world, ball);

    const floor = Matter.Bodies.rectangle(pX(10), pY(14), pX(18), 20, {
      isStatic: true,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);
  },

  'velocity-ball': (world, log) => {
    log('Test: Ball with initial velocity (10, 0)');
    const ball = Matter.Bodies.circle(pX(2), pY(7), 25, {
      restitution: 0.6,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      render: { fillStyle: '#60a5fa' },
    });
    Matter.Body.setVelocity(ball, { x: 10, y: 0 });
    Matter.World.add(world, ball);

    const floor = Matter.Bodies.rectangle(pX(10), pY(14), pX(18), 20, {
      isStatic: true,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);

    log(`Ball velocity: (${ball.velocity.x}, ${ball.velocity.y})`);
  },

  'friction-compare': (world, log) => {
    log('Test: Three balls with different friction');

    const floor = Matter.Bodies.rectangle(pX(10), pY(13), pX(18), 20, {
      isStatic: true,
      angle: Math.PI / 20,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);

    const ball1 = Matter.Bodies.circle(pX(4), pY(4), 20, {
      friction: 0.8,
      frictionAir: 0,
      render: { fillStyle: '#ef4444' },
    });

    const ball2 = Matter.Bodies.circle(pX(10), pY(4), 20, {
      friction: 0.3,
      frictionAir: 0,
      render: { fillStyle: '#facc15' },
    });

    const ball3 = Matter.Bodies.circle(pX(16), pY(4), 20, {
      friction: 0,
      frictionAir: 0,
      render: { fillStyle: '#4ade80' },
    });

    Matter.World.add(world, [ball1, ball2, ball3]);
    log('Red=high friction, Yellow=medium, Green=no friction');
  },

  'restitution-compare': (world, log) => {
    log('Test: Three balls with different restitution (bounce)');

    const floor = Matter.Bodies.rectangle(pX(10), pY(14), pX(18), 20, {
      isStatic: true,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);

    const ball1 = Matter.Bodies.circle(pX(5), pY(2), 20, {
      restitution: 0,
      render: { fillStyle: '#ef4444' },
    });

    const ball2 = Matter.Bodies.circle(pX(10), pY(2), 20, {
      restitution: 0.5,
      render: { fillStyle: '#facc15' },
    });

    const ball3 = Matter.Bodies.circle(pX(15), pY(2), 20, {
      restitution: 1.0,
      render: { fillStyle: '#4ade80' },
    });

    Matter.World.add(world, [ball1, ball2, ball3]);
    log('Red=no bounce, Yellow=50%, Green=100%');
  },

  'static-to-dynamic': (world, log, addEvent) => {
    log('Test: Static body becomes dynamic after 1 second');

    const ball = Matter.Bodies.circle(pX(10), pY(5), 30, {
      isStatic: true,
      restitution: 0.8,
      render: { fillStyle: '#a78bfa' },
    });
    Matter.World.add(world, ball);

    const floor = Matter.Bodies.rectangle(pX(10), pY(14), pX(18), 20, {
      isStatic: true,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);

    addEvent(
      1.0,
      () => {
        Matter.Body.setStatic(ball, false);
        log('Ball is now dynamic!', 'warn');
      },
      'Make ball dynamic'
    );
  },

  'velocity-before-dynamic': (world, log, addEvent) => {
    log('Test: Set velocity BEFORE making dynamic (sample.html pattern)');

    const ball = Matter.Bodies.circle(pX(2), pY(7), 30, {
      isStatic: true,
      friction: 0,
      frictionAir: 0,
      restitution: 0.8,
      render: { fillStyle: '#4ade80' },
    });

    Matter.Body.setVelocity(ball, { x: 15, y: -5 });
    log(`Velocity set while static: (${ball.velocity.x}, ${ball.velocity.y})`);

    Matter.World.add(world, ball);
    log(`Ball added to world. ID: ${ball.id}, Position: (${ball.position.x.toFixed(0)}, ${ball.position.y.toFixed(0)})`);

    addEvent(
      0.5,
      () => {
        log(`--- BEFORE setStatic(false) ---`, 'warn');
        log(`Ball exists in world: ${Matter.Composite.allBodies(world).includes(ball)}`);
        log(`Ball isStatic: ${ball.isStatic}`);
        log(`Ball position: (${ball.position.x.toFixed(2)}, ${ball.position.y.toFixed(2)})`);
        log(`Ball velocity: (${ball.velocity.x.toFixed(2)}, ${ball.velocity.y.toFixed(2)})`);
        log(`Ball bounds: min(${ball.bounds.min.x.toFixed(0)}, ${ball.bounds.min.y.toFixed(0)}) max(${ball.bounds.max.x.toFixed(0)}, ${ball.bounds.max.y.toFixed(0)})`);

        Matter.Body.setStatic(ball, false);

        log(`--- AFTER setStatic(false) ---`, 'success');
        log(`Ball exists in world: ${Matter.Composite.allBodies(world).includes(ball)}`);
        log(`Ball isStatic: ${ball.isStatic}`);
        log(`Ball position: (${ball.position.x.toFixed(2)}, ${ball.position.y.toFixed(2)})`);
        log(`Ball velocity: (${ball.velocity.x.toFixed(2)}, ${ball.velocity.y.toFixed(2)})`);
        log(`Ball bounds: min(${ball.bounds.min.x.toFixed(0)}, ${ball.bounds.min.y.toFixed(0)}) max(${ball.bounds.max.x.toFixed(0)}, ${ball.bounds.max.y.toFixed(0)})`);
        log(`Total bodies in world: ${Matter.Composite.allBodies(world).length}`);
      },
      'Make dynamic'
    );
  },

  'velocity-after-dynamic': (world, log, addEvent) => {
    log('Test: Set velocity AFTER making dynamic');

    const ball = Matter.Bodies.circle(pX(2), pY(7), 30, {
      isStatic: true,
      friction: 0,
      frictionAir: 0,
      restitution: 0.8,
      render: { fillStyle: '#60a5fa' },
    });

    Matter.World.add(world, ball);

    addEvent(
      0.5,
      () => {
        Matter.Body.setStatic(ball, false);
        Matter.Body.setVelocity(ball, { x: 15, y: -5 });
        log(`Velocity set after dynamic: (${ball.velocity.x}, ${ball.velocity.y})`, 'success');
      },
      'Make dynamic then set velocity'
    );
  },

  'projectile-simple': (world, log, addEvent) => {
    log('Test: Simple circle projectile (recommended)');

    const projectile = Matter.Bodies.circle(pX(2), pY(7), 20, {
      render: { fillStyle: '#ef4444', strokeStyle: '#b91c1c', lineWidth: 3 },
      restitution: 0.8,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      isStatic: true,
    });

    Matter.Body.setVelocity(projectile, { x: 15, y: -5 });
    Matter.Body.setAngularVelocity(projectile, 0.3);

    Matter.World.add(world, projectile);

    addEvent(
      0.1,
      () => {
        Matter.Body.setStatic(projectile, false);
        log(
          `Projectile launched with velocity: (${projectile.velocity.x}, ${projectile.velocity.y})`,
          'success'
        );
      },
      'Launch projectile'
    );
  },

  'multiple-projectiles': (world, log, addEvent) => {
    log('Test: Multiple projectiles (Level 4 pattern)');

    const createProjectile = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      angVel: number,
      delay: number,
      name: string
    ) => {
      log(`Creating ${name} at (${x.toFixed(0)}, ${y.toFixed(0)}) with velocity (${vx}, ${vy})`);

      const p = Matter.Bodies.circle(x, y, 20, {
        render: { fillStyle: '#ef4444', strokeStyle: '#b91c1c', lineWidth: 3 },
        restitution: 0.8,
        friction: 0,
        frictionAir: 0,
        frictionStatic: 0,
        isStatic: true,
      });

      Matter.Body.setVelocity(p, { x: vx, y: vy });
      Matter.Body.setAngularVelocity(p, angVel);
      log(`${name} ID: ${p.id}, velocity set: (${p.velocity.x}, ${p.velocity.y})`);

      Matter.World.add(world, p);

      addEvent(
        delay,
        () => {
          log(`${name} BEFORE dynamic: pos(${p.position.x.toFixed(0)}, ${p.position.y.toFixed(0)}) vel(${p.velocity.x.toFixed(2)}, ${p.velocity.y.toFixed(2)}) static:${p.isStatic}`, 'warn');

          Matter.Body.setStatic(p, false);

          log(`${name} AFTER dynamic: pos(${p.position.x.toFixed(0)}, ${p.position.y.toFixed(0)}) vel(${p.velocity.x.toFixed(2)}, ${p.velocity.y.toFixed(2)}) static:${p.isStatic}`, 'success');
        },
        name
      );

      return p;
    };

    const ball = Matter.Bodies.circle(pX(10), pY(2), 25, {
      restitution: 0.5,
      friction: 0.001,
      frictionAir: 0.001,
      render: { fillStyle: '#60a5fa' },
    });
    Matter.World.add(world, ball);

    const goal = Matter.Bodies.rectangle(pX(10), pY(13), pX(2), pY(2), {
      isStatic: true,
      isSensor: true,
      render: { fillStyle: '#4ade80', opacity: 0.3 },
    });
    Matter.World.add(world, goal);

    createProjectile(pX(2), pY(5), 15, -5, 0.3, 0.1, 'Projectile 1');
    createProjectile(pX(18), pY(8), -15, -5, -0.3, 0.3, 'Projectile 2');
    createProjectile(pX(2), pY(11), 15, -5, 0.3, 0.5, 'Projectile 3');

    log('Blue=ball, Red=projectiles, Green=goal');
  },

  'delayed-events': (world, log, addEvent) => {
    log('Test: Multiple delayed events');

    const colors = ['#ef4444', '#facc15', '#4ade80', '#60a5fa', '#a78bfa'];

    for (let i = 0; i < 5; i++) {
      addEvent(
        i * 0.5,
        () => {
          const ball = Matter.Bodies.circle(pX(4 + i * 3), pY(2), 20, {
            restitution: 0.8,
            render: { fillStyle: colors[i] },
          });
          Matter.World.add(world, ball);
        },
        `Spawn ball ${i + 1}`
      );
    }

    const floor = Matter.Bodies.rectangle(pX(10), pY(14), pX(18), 20, {
      isStatic: true,
      render: { fillStyle: '#1a1a1a' },
    });
    Matter.World.add(world, floor);
  },

  'constraint-pendulum': (world, log) => {
    log('Test: Pendulum with constraint');

    const anchorX = pX(10);
    const anchorY = pY(2);
    const length = pY(5);

    const ball = Matter.Bodies.circle(anchorX + length, anchorY, 25, {
      inertia: Infinity,
      restitution: 0.1,
      friction: 0,
      frictionAir: 0,
      render: { fillStyle: '#a78bfa' },
    });

    const constraint = Matter.Constraint.create({
      pointA: { x: anchorX, y: anchorY },
      bodyB: ball,
      stiffness: 1,
      length: length,
      render: { strokeStyle: '#000', lineWidth: 2 },
    });

    Matter.World.add(world, [ball, constraint]);

    log('Pendulum swings under gravity');
  },

  'compound-body': (world, log, _addEvent, engine) => {
    log('Test: Compound body with rotation');

    const centerX = pX(10);
    const centerY = pY(7);

    const cross = Matter.Body.create({
      parts: [
        Matter.Bodies.rectangle(centerX, centerY, pX(6), 15, {
          render: { fillStyle: '#1a1a1a' },
        }),
        Matter.Bodies.rectangle(centerX, centerY, 15, pX(6), {
          render: { fillStyle: '#1a1a1a' },
        }),
      ],
      isStatic: true,
    });

    Matter.World.add(world, cross);

    // Register rotation event (when engine is available)
    if (engine) {
      Matter.Events.on(engine, 'beforeUpdate', () => {
        Matter.Body.rotate(cross, -0.02);
      });
      log('Rotation event registered');
    } else {
      log('Engine not available, rotation disabled', 'warn');
    }

    const ball1 = Matter.Bodies.circle(pX(5), pY(2), 20, {
      restitution: 0.8,
      render: { fillStyle: '#60a5fa' },
    });
    const ball2 = Matter.Bodies.circle(pX(15), pY(2), 20, {
      restitution: 0.8,
      render: { fillStyle: '#4ade80' },
    });

    Matter.World.add(world, [ball1, ball2]);

    log('Cross rotates, balls bounce off');
  },
};
