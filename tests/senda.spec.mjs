/* global window -- el código de page.evaluate corre en el navegador */
import { test, expect } from '@playwright/test';

// Senda Eterna en solitario: escritorio y móvil (proyectos de playwright.config.mjs).
test.describe('Senda Eterna', () => {
  test('elegir Guardiana, colocar una carta, pausar y retirarse muestra el resultado', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/games/senda/?seed=7&cards=nido');
    await page.getByTestId('hero-guardiana').click();
    await expect(page.getByTestId('hero-guardiana')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('start-free').click();

    const board = page.getByTestId('board');
    await expect(board).toBeVisible();
    const cards = page.getByTestId('hand-card');
    await expect(cards).toHaveCount(1);

    // Pausa primero: así la partida no avanza mientras se coloca la carta.
    await page.getByTestId('btn-pause').click();
    await expect(page.getByTestId('btn-pause')).toHaveAttribute('aria-pressed', 'true');

    // Un tramo del camino cualquiera (no la hoguera): se pregunta a la simulación, no se adivina.
    const target = await page.evaluate(() => {
      const { path } = window.Senda.run.state.map;
      return path[3];
    });
    await cards.first().click();
    const box = await board.boundingBox();
    await page.mouse.click(
      box.x + ((target.x + 0.5) / 21) * box.width,
      box.y + ((target.y + 0.5) / 12) * box.height,
    );
    await expect(cards).toHaveCount(0);
    const log = await page.evaluate(() => window.Senda.run.actionLog);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ type: 'place', card: 0, x: target.x, y: target.y });
    await expect(page.locator('#hud-boss')).toHaveText('1/40');

    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    if (!(await page.getByTestId('result').isVisible())) await retreat.click(); // fuera de la hoguera pide confirmar
    await expect(page.getByTestId('result')).toBeVisible();
    await expect(page.locator('#result-title')).toHaveText('Te retiraste');

    expect(errors).toEqual([]);
  });

  test('sin ?cards= la expedición empieza con la mano inicial y se puede colocar una carta', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/?seed=7');
    await page.getByTestId('hero-guardiana').click();
    await page.getByTestId('start-free').click();
    await page.getByTestId('btn-pause').click();
    const cards = page.getByTestId('hand-card');
    await expect(cards).toHaveCount(4);
    const start = await page.evaluate(() => ({
      hand: window.Senda.run.state.hand,
      moths: Object.values(window.Senda.run.state.enemies).flat().length,
      target: window.Senda.run.state.map.path[3],
    }));
    expect(start.hand).toEqual(['nido', 'charca', 'osario', 'huerto']);
    expect(start.moths).toBeGreaterThanOrEqual(2);
    await cards.first().click();
    const board = page.getByTestId('board');
    const box = await board.boundingBox();
    await page.mouse.click(
      box.x + ((start.target.x + 0.5) / 21) * box.width,
      box.y + ((start.target.y + 0.5) / 12) * box.height,
    );
    await expect(cards).toHaveCount(3);
    const log = await page.evaluate(() => window.Senda.run.actionLog);
    expect(log[0]).toMatchObject({ type: 'place', card: 0, x: start.target.x, y: start.target.y });
    expect(errors).toEqual([]);
  });

  test('el invocador arranca y avanza con la simulación', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/');
    await page.getByTestId('hero-invocador').click();
    await page.getByTestId('start-free').click();
    await expect.poll(() => page.evaluate(() => window.Senda.run.state.tick)).toBeGreaterThan(5);
    await expect(page.getByTestId('btn-skill')).toHaveAttribute('aria-disabled', 'true');
    expect(errors).toEqual([]);
  });

  test('en localhost, ?cards= reparte varias cartas al empezar', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/?cards=nido,torre');
    await page.getByTestId('start-free').click();
    await expect(page.getByTestId('hand-card')).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('la habilidad de la Guardiana se activa en combate con Firmeza y se acepta al pulsarla', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/?seed=7');
    await page.getByTestId('hero-guardiana').click();
    await page.getByTestId('start-free').click();
    const skill = page.getByTestId('btn-skill');
    await expect(skill).toHaveAttribute('aria-disabled', 'true'); // fuera de combate
    // Un enemigo duro y flojo en la casilla siguiente: la pelea dura lo bastante para acumular Firmeza.
    await page.evaluate(async () => {
      const sim = await import('/games/senda/sim/index.js');
      const { state } = window.Senda.run;
      const foe = sim.makeEnemy(state, 'sapo');
      foe.hp = foe.maxHp = 100000;
      foe.dmg = 1;
      state.enemies[(state.pos + 1) % state.map.path.length] = [foe];
    });
    await page.locator('#btn-x2').click();
    await expect
      .poll(() =>
        page.evaluate(() => !!window.Senda.run.state.fight && window.Senda.run.state.firmeza >= 1),
      )
      .toBe(true);
    await expect(skill).toHaveAttribute('aria-disabled', 'false');
    await skill.click();
    const after = await page.evaluate(() => ({
      log: window.Senda.run.actionLog.filter((a) => a.type === 'skill').length,
      cooldown: window.Senda.run.state.skill.cooldown,
    }));
    expect(after.log).toBe(1);
    expect(after.cooldown).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('la expedición del día pide la semilla al servidor, envía el registro y muestra el ranking', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    // Con nombre guardado el envío es automático (sin él se pide el nombre: ver el test siguiente).
    await page.addInitScript(() => localStorage.setItem('sma_player_name', 'Tester'));
    await page.goto('/games/senda/');
    const daily = await page.evaluate(() => fetch('/api/senda/daily').then((r) => r.json()));
    await page.getByTestId('start-daily').click();
    await expect(page.getByTestId('board')).toBeVisible();
    const run = await page.evaluate(() => ({
      seed: window.Senda.run.seed,
      day: window.Senda.run.day,
      online: window.Senda.run.online,
      debug: window.Senda.run.debug,
    }));
    expect(run).toEqual({ seed: daily.seed, day: daily.day, online: true, debug: false });
    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    if (!(await page.getByTestId('result').isVisible())) await retreat.click();
    await expect(page.getByTestId('result-ranking')).toBeVisible();
    await expect(page.locator('#result-rank-status')).toContainText('Tu puesto');
    await expect(page.locator('#result-rank-list li.me')).toHaveCount(1);
    expect(await page.locator('#result-rank-list li').count()).toBeLessThanOrEqual(10);

    // Desde el inicio también se ve el ranking del día.
    await page.locator('#btn-again').click();
    await page.getByTestId('start-ranking').click();
    await expect(page.locator('#ranking-list li').first()).toBeVisible();
    await page.locator('#rk-invocador').click();
    await expect(page.locator('#rk-invocador')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#ranking-back').click();
    await expect(page.getByTestId('start-daily')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('sin servidor, la expedición del día sigue jugable y dice que no hay ranking', async ({
    page,
  }) => {
    await page.route('**/api/senda/**', (route) => route.abort());
    await page.goto('/games/senda/');
    await page.getByTestId('start-daily').click();
    await expect(page.getByTestId('board')).toBeVisible();
    expect(await page.evaluate(() => window.Senda.run.online)).toBe(false);
    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    if (!(await page.getByTestId('result').isVisible())) await retreat.click();
    await expect(page.locator('#result-rank-status')).toHaveText('Ranking no disponible');
  });

  test('las partidas de depuración (?seed=) no se envían al ranking', async ({ page }) => {
    let posts = 0;
    await page.route('**/api/senda/runs', (route) => {
      posts++;
      return route.continue();
    });
    await page.goto('/games/senda/?seed=7');
    await page.getByTestId('start-free').click();
    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    if (!(await page.getByTestId('result').isVisible())) await retreat.click();
    await expect(page.getByTestId('result')).toBeVisible();
    await expect(page.getByTestId('result-ranking')).toBeHidden();
    expect(posts).toBe(0);
  });

  test('retirada armada en la hoguera: conserva el 100 % y el registro se repite igual', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/games/senda/?seed=7');
    await page.getByTestId('hero-guardiana').click();
    await page.getByTestId('start-free').click();
    await page.locator('#btn-x2').click();
    // La vuelta 1 ya empezó: el héroe sale de la hoguera.
    await page.waitForFunction(() => {
      const s = window.Senda.run.state;
      return s.pos > 0 || s.step > 0;
    });
    const retreat = page.getByTestId('btn-retreat');
    await retreat.click();
    await expect(page.getByTestId('btn-retreat-now')).toContainText('60 %');
    await expect(page.getByTestId('btn-retreat-camp')).toContainText('100 %');
    // Armar y cancelar: sigue pendiente de forma visible y reversible.
    await page.getByTestId('btn-retreat-camp').click();
    await expect(retreat).toHaveAttribute('data-pending', 'true');
    await retreat.click();
    await expect(retreat).not.toHaveAttribute('data-pending', 'true');
    await retreat.click();
    await page.getByTestId('btn-retreat-camp').click();
    await expect(retreat).toHaveAttribute('data-pending', 'true');

    await expect(page.getByTestId('result')).toBeVisible({ timeout: 60_000 });
    const out = await page.evaluate(async () => {
      const sim = await import('/games/senda/sim/index.js');
      const { state, seed, hero, actionLog } = window.Senda.run;
      const replay = sim.simulate({ seed, hero, actions: actionLog });
      return {
        status: state.status,
        keep: state.keepFraction,
        atCamp: state.pos === 0 && state.step === 0,
        log: actionLog.map((a) => a.type),
        local: sim.finalScore(state).score,
        replayed: replay.error || replay.score.score,
      };
    });
    expect(out.status).toBe('retreated');
    expect(out.keep).toBe(1);
    expect(out.atCamp).toBe(true);
    expect(out.log.filter((t) => t === 'retreat')).toHaveLength(1);
    expect(out.replayed).toBe(out.local);
    expect(errors).toEqual([]);
  });

  test('sin nombre guardado el día pide el nombre antes de enviar y el ranking lo muestra', async ({
    page,
  }, testInfo) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    let posts = 0;
    await page.route('**/api/senda/runs', (route) => {
      posts++;
      return route.continue();
    });
    const name = `Marta-${testInfo.project.name}`;
    await page.goto('/games/senda/');
    expect(await page.evaluate(() => localStorage.getItem('sma_player_name'))).toBeNull();
    await page.getByTestId('start-daily').click();
    await expect(page.getByTestId('board')).toBeVisible();
    await page.getByTestId('btn-pause').click();

    // Una carta en un sitio válido (distinto por proyecto: así el registro no se repite entre ellos).
    const offset = testInfo.project.name === 'mobile' ? 1 : 0;
    const target = await page.evaluate(
      async ({ offset }) => {
        const sim = await import('/games/senda/sim/index.js');
        const { state } = window.Senda.run;
        const found = [];
        for (let y = 0; y < sim.GRID_HEIGHT; y++) {
          for (let x = 0; x < sim.GRID_WIDTH; x++) {
            const probe = structuredClone(state);
            if (sim.applyAction(probe, { type: 'place', card: 0, x, y }).ok) found.push({ x, y });
          }
        }
        return found[offset];
      },
      { offset },
    );
    await page.getByTestId('hand-card').first().click();
    const box = await page.getByTestId('board').boundingBox();
    await page.mouse.click(
      box.x + ((target.x + 0.5) / 21) * box.width,
      box.y + ((target.y + 0.5) / 12) * box.height,
    );
    await expect
      .poll(() => page.evaluate(() => window.Senda.run.actionLog.some((a) => a.type === 'place')))
      .toBe(true);

    await page.getByTestId('btn-retreat').click();
    if (!(await page.getByTestId('result').isVisible())) {
      await page.getByTestId('btn-retreat-now').click();
    }
    await expect(page.getByTestId('result')).toBeVisible();
    // Aún no se envió nada: el formulario espera el nombre.
    await expect(page.getByTestId('result-name-form')).toBeVisible();
    expect(posts).toBe(0);
    await page.getByTestId('result-name').fill(name);
    await page.getByTestId('result-send').click();
    await expect(page.locator('#result-rank-status')).toContainText('Tu puesto');
    await expect(page.locator('#result-rank-list li.me')).toContainText(name);
    await expect(page.getByTestId('result-name-form')).toBeHidden();
    expect(posts).toBe(1);
    expect(await page.evaluate(() => localStorage.getItem('sma_player_name'))).toBe(name);

    // La puntuación que dice el servidor es la que calcula el cliente con el mismo registro.
    const local = await page.evaluate(async () => {
      const sim = await import('/games/senda/sim/index.js');
      return sim.finalScore(window.Senda.run.state).score;
    });
    const statusText = await page.locator('#result-rank-status').textContent();
    expect(Number(/servidor: (\d+)/.exec(statusText)[1])).toBe(local);
    expect(errors).toEqual([]);
  });});
