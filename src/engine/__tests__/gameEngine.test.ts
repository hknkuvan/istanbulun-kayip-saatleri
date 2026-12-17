import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accessibleInteractables,
  chooseEnding,
  currentHint,
  interact,
  prepareFinalChoiceReplay,
  resetVoyage,
  restartChapter,
  selectChapter,
  setEraBlend,
} from '../gameEngine.ts';
import { createInitialGameState, hasFlag, hasItem } from '../models.ts';

test('Full 3-chapter playthrough unlocks both endings and enforces puzzle mechanisms', () => {
  let state = createInitialGameState();

  // Cannot slide era before obtaining ticket
  assert.equal(setEraBlend(1, state).eraBlend, 0);

  // Chapter 1: Ticket Booth -> acquire ticket
  let res = interact('c1_ticket_booth', state);
  state = res.newState;
  assert.equal(res.acquiredItem, 'old_ferry_ticket');
  assert.ok(hasFlag(state, 'ticket_obtained'));

  // Lantern post in 1987 blocked until BOTH cinema notes read
  state = setEraBlend(1, state);
  res = interact('c1_lantern_post', state);
  assert.equal(res.acquiredItem, undefined);
  assert.equal(res.dialogue.mechanism, undefined);

  // Read cinema in 1987, then 00:00
  state = interact('c1_cinema_board', state).newState;
  state = setEraBlend(0, state);
  state = interact('c1_cinema_board', state).newState;
  assert.ok(hasFlag(state, 'cinema_present_read'));
  assert.ok(hasFlag(state, 'cinema_past_read'));

  // Lantern post opens lock mechanism; wrong time rejected; 23:45 succeeds
  state = setEraBlend(1, state);
  res = interact('c1_lantern_post', state);
  assert.equal(res.dialogue.mechanism, 'lantern_lock');

  res = interact('c1_lantern_post', state, {
    type: 'departure',
    hour: 22,
    minute: 15,
  });
  assert.equal(res.dialogue.mechanism, 'lantern_lock');
  assert.equal(res.dialogue.headline, 'Kilit açılmadı');

  res = interact('c1_lantern_post', state, {
    type: 'departure',
    hour: 23,
    minute: 45,
  });
  state = res.newState;
  assert.equal(res.acquiredItem, 'pier_winding_key');
  assert.ok(hasItem(state, 'pier_winding_key'));

  // Wind clock tower in 00:00, board M/V Kalender
  state = setEraBlend(0, state);
  state = interact('c1_clock_tower', state).newState;
  assert.ok(hasFlag(state, 'clock_tower_wound'));

  res = interact('c1_ferry_gangway', state);
  state = res.newState;
  assert.equal(res.unlockedChapter, 'mv_kalender');
  assert.equal(state.currentChapter, 'mv_kalender');

  // Chapter 2: Valve wheel in 1987, open boiler in 1987, thaw compass in 00:00
  state = setEraBlend(1, state);
  state = interact('c2_tool_locker', state).newState;
  assert.ok(hasItem(state, 'brass_valve_wheel'));

  state = interact('c2_boiler_valve', state).newState;
  assert.ok(hasFlag(state, 'boiler_valve_opened_past'));

  state = setEraBlend(0, state);
  state = interact('c2_compass_binnacle', state).newState;
  assert.ok(hasItem(state, 'compass_needle'));

  // Telegraph blocked until logbook is read
  res = interact('c2_bridge_telegraph', state);
  assert.equal(res.dialogue.mechanism, undefined);

  state = interact('c2_captain_logbook', state).newState;
  res = interact('c2_bridge_telegraph', state);
  assert.equal(res.dialogue.mechanism, 'telegraph');

  // Wrong command rejected
  res = interact('c2_bridge_telegraph', state, {
    type: 'command',
    order: 'Tornistan',
  });
  assert.equal(res.dialogue.mechanism, 'telegraph');

  // Correct command unlocks Chapter 3
  res = interact('c2_bridge_telegraph', state, {
    type: 'command',
    order: 'İleri Yarım',
  });
  state = res.newState;
  assert.equal(res.unlockedChapter, 'kiz_kulesi_island');
  assert.equal(state.currentChapter, 'kiz_kulesi_island');

  // Chapter 3: Speak to Grandfather in 00:00, place prism + grab paper boat in 1987
  state = interact('c3_grandfather_lantern', state).newState;
  assert.ok(hasItem(state, 'lantern_prism'));

  state = setEraBlend(1, state);
  state = interact('c3_lighthouse_lens', state).newState;
  assert.ok(hasFlag(state, 'lighthouse_prism_placed'));

  state = interact('c3_paper_boat', state).newState;
  assert.ok(hasItem(state, 'pendulum_weight'));

  // Trigger Chronometer in 00:00
  state = setEraBlend(0, state);
  res = interact('c3_chronometer_altar', state);
  state = res.newState;
  assert.equal(res.didTriggerFinalChoice, true);
  assert.equal(state.isPresentingFinalChoice, true);

  // Ending 1: Awaken to Dawn
  const afterDawn = chooseEnding('awaken_to_dawn', state);
  assert.ok(afterDawn);
  state = afterDawn;
  assert.equal(state.activeEnding, 'awaken_to_dawn');
  assert.deepEqual(state.discoveredEndings, ['awaken_to_dawn']);

  // Replay final choice -> Ending 2: Return to Past
  state = prepareFinalChoiceReplay(state);
  assert.equal(state.isPresentingFinalChoice, true);
  const afterPast = chooseEnding('return_to_past', state);
  assert.ok(afterPast);
  state = afterPast;
  assert.equal(state.activeEnding, 'return_to_past');
  assert.equal(state.discoveredEndings.length, 2);

  // Chapter selection & restart work cleanly without losing ticket in Ch2
  state = selectChapter('mv_kalender', state);
  state = restartChapter('mv_kalender', state);
  assert.ok(hasItem(state, 'old_ferry_ticket'));
  assert.equal(currentHint(state).targetInteractable, 'c2_captain_logbook');
});

test('Guards reject premature endings, cross-chapter interactions, and preserve endings on reset', () => {
  let state = createInitialGameState();

  // Premature ending choice rejected
  assert.equal(chooseEnding('awaken_to_dawn', state), null);

  // Cross-chapter interaction rejected gracefully
  const cross = interact('c2_boiler_valve', state);
  assert.equal(cross.newState, state);
  assert.equal(cross.dialogue.headline, 'Başka Bir İskele');

  // Accessible interactables list matches chapter 1 (6 landmarks)
  assert.equal(accessibleInteractables(state).length, 6);

  // Reset voyage preserves discovered endings when requested
  state = { ...state, discoveredEndings: ['awaken_to_dawn'] };
  const resetKeep = resetVoyage(state, true);
  assert.deepEqual(resetKeep.discoveredEndings, ['awaken_to_dawn']);
  assert.equal(resetKeep.currentChapter, 'kadikoy_pier');
  assert.equal(resetKeep.flags.length, 0);
});
