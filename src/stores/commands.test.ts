import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  closeIsland,
  expandFaction,
  openIsland,
  resetAll,
  setFilterMode,
  setRankingBoard,
  selectGuildMember,
  toggleFactionView,
  toggleGuildFilter,
  togglePlayerFilter,
} from "./commands";
import { useMapView } from "./mapView";
import { usePanel } from "./panel";
import { useSelection } from "./selection";

afterEach(() => {
  usePanel.setState(usePanel.getInitialState(), true);
  useSelection.setState(useSelection.getInitialState(), true);
  useMapView.setState(useMapView.getInitialState(), true);
});

test("Faction selection stays single when personal multi-select is enabled", () => {
  setRankingBoard("player");
  setFilterMode(false);
  setRankingBoard("faction");
  toggleFactionView("f1");
  toggleGuildFilter("g1");
  selectGuildMember("g1", "p1");

  toggleFactionView("f2");
  assert.equal(usePanel.getState().openFaction, "f2");
  assert.equal(usePanel.getState().openGuild, null);
  assert.equal(usePanel.getState().selectedMember, null);
  assert.equal(useMapView.getState().filter, null);

  toggleGuildFilter("g2");
  toggleGuildFilter("g3");
  assert.equal(usePanel.getState().openGuild, "g3");
  assert.deepEqual(useMapView.getState().filter, { kind: "guild", id: "g3" });

  toggleFactionView("f2");
  assert.equal(usePanel.getState().openFaction, null);
  assert.equal(usePanel.getState().openGuild, null);
  assert.equal(useMapView.getState().filter, null);

  setRankingBoard("player");
  assert.equal(usePanel.getState().filterMode, false);
});

test("Opening, switching and closing details preserves the player board and filter", () => {
  usePanel.getState().setBoard("player");
  togglePlayerFilter("p1");

  openIsland("1-1");
  assert.equal(useSelection.getState().selected, "1-1");
  openIsland("2-1");
  assert.equal(useSelection.getState().selected, "2-1");
  closeIsland();

  assert.equal(useSelection.getState().selected, null);
  assert.equal(usePanel.getState().board, "player");
  assert.equal(usePanel.getState().openPlayer, "p1");
  assert.deepEqual(useMapView.getState().filter, { kind: "player", id: "p1" });
});

test("Reopening the same island requests camera framing again", () => {
  openIsland("1-1");
  const firstRequest = useSelection.getState().openRequest;

  openIsland("1-1");
  assert.equal(useSelection.getState().selected, "1-1");
  assert.equal(useSelection.getState().openRequest, firstRequest + 1);
});

test("Reset closes island details and clears the active ranking filter", () => {
  togglePlayerFilter("p1");
  openIsland("1-1");
  resetAll();
  assert.equal(useSelection.getState().selected, null);
  assert.equal(usePanel.getState().openPlayer, null);
  assert.equal(useMapView.getState().filter, null);
});

test("Opening a base switches to its faction without opening island details", () => {
  const baseId = "base-east";
  setRankingBoard("player");
  togglePlayerFilter("p1");
  openIsland(baseId);
  const faction = "east";
  assert.equal(usePanel.getState().board, "faction");
  assert.equal(usePanel.getState().openFaction, faction);
  assert.equal(useSelection.getState().selected, null);
  assert.equal(useMapView.getState().filter, null);
  assert.deepEqual(usePanel.getState().factionFocus, { factionId: faction });
});

test("Reopening the same faction preserves tab and guild selection", () => {
  expandFaction("f1");
  usePanel.getState().setFactionTab("f1", "stats");
  toggleGuildFilter("g1");
  const firstFocus = usePanel.getState().factionFocus;
  expandFaction("f1");
  assert.equal(usePanel.getState().openFaction, "f1");
  assert.equal(usePanel.getState().factionTabs.f1, "stats");
  assert.equal(usePanel.getState().openGuild, "g1");
  assert.notEqual(usePanel.getState().factionFocus, firstFocus);
});

test("Island detail is secondary to the expanded faction and its highlights", () => {
  expandFaction("f1");
  usePanel.getState().setFactionTab("f1", "stats");
  useMapView.getState().setBaseHighlight(new Set(["1-1"]));
  const focus = usePanel.getState().factionFocus;
  openIsland("1-1");
  closeIsland();
  assert.equal(usePanel.getState().openFaction, "f1");
  assert.equal(usePanel.getState().factionTabs.f1, "stats");
  assert.equal(usePanel.getState().factionFocus, focus);
  assert.deepEqual(useMapView.getState().baseHighlight, new Set(["1-1"]));
});

test("Collapsing faction closes secondary detail, clears filters and requests overview", () => {
  expandFaction("f1");
  toggleGuildFilter("g1");
  selectGuildMember("g1", "p1");
  useMapView.getState().setBaseHighlight(new Set(["1-1"]));
  openIsland("1-1");
  toggleFactionView("f1");
  assert.equal(usePanel.getState().openFaction, null);
  assert.equal(usePanel.getState().openGuild, null);
  assert.equal(usePanel.getState().selectedMember, null);
  assert.equal(useSelection.getState().selected, null);
  assert.equal(useMapView.getState().baseHighlight, null);
  assert.equal(useMapView.getState().filter, null);
  assert.deepEqual(usePanel.getState().factionFocus, { factionId: null });
});
