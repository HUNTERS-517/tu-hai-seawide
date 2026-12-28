import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { selectNodeHighlight, useMapView } from "./mapView";

afterEach(() => {
  useMapView.setState(useMapView.getInitialState(), true);
});

test("The active base filter overrides the ranking and clearing it restores the ranking", () => {
  const ranking = new Set(["1-1"]);
  const base = new Set(["2-1"]);
  const { setRankingHighlight, setBaseHighlight } = useMapView.getState();
  const activeHighlight = () => selectNodeHighlight(useMapView.getState());

  setRankingHighlight(ranking);
  setBaseHighlight(null);
  assert.equal(activeHighlight(), ranking);

  setBaseHighlight(base);
  assert.equal(activeHighlight(), base);

  setBaseHighlight(null);
  assert.equal(activeHighlight(), ranking);
});
