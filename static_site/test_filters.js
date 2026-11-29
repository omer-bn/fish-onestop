const assert = require("assert");
const F = require("./filters.js");

const rows = [
  { id: "a", speciesId: "red-amphiprion-bicinctus", latin: "Amphiprion bicinctus", english: "Red Sea clownfish", hebrew: "שושנון אילתי", siteId: "iui", siteEnglish: "IUI", siteHebrew: "המכון", date: "2026-06-12" },
  { id: "b", speciesId: "red-pseudanthias-squamipinnis", latin: "Pseudanthias squamipinnis", english: "Sea goldie", hebrew: "פזית ים סוף", siteId: "iui", siteEnglish: "IUI", siteHebrew: "המכון", date: "2026-08-01" },
  { id: "c", speciesId: "med-sparus-aurata", latin: "Sparus aurata", english: "Gilt-head bream", hebrew: "ספרוס זהוב", siteId: "achziv", siteEnglish: "Achziv", siteHebrew: "אכזיב", date: "2026-08-20" },
  { id: "d", speciesId: "med-sparus-aurata", latin: "Sparus aurata", english: "Gilt-head bream", hebrew: "ספרוס", siteId: "caesarea", siteEnglish: "Caesarea", siteHebrew: "קיסריה", date: "not-a-date" },
  { id: "e", speciesId: "bad id", siteId: "also bad", date: "2026-01-01" },
];

assert.strictEqual(F.monthOf("2026-06-12"), 6);
assert.strictEqual(F.monthOf("2026-13-01"), null);
assert.strictEqual(F.monthOf(""), null);
assert.strictEqual(F.monthOf("June"), null);

const options = F.optionsFromSightings(rows);
assert.deepStrictEqual(options.months, [1, 6, 8]);
assert.deepStrictEqual(options.sites.map((row) => row.id), ["achziv", "caesarea", "iui"]);
assert.deepStrictEqual(options.species.map((row) => row.id), ["red-amphiprion-bicinctus", "red-pseudanthias-squamipinnis", "med-sparus-aurata"].sort((a, b) => {
  const latin = { "red-amphiprion-bicinctus": "Amphiprion bicinctus", "red-pseudanthias-squamipinnis": "Pseudanthias squamipinnis", "med-sparus-aurata": "Sparus aurata" };
  return latin[a].localeCompare(latin[b], "en");
}));
assert.ok(!options.sites.some((row) => row.id === "also bad"));
assert.ok(!options.species.some((row) => row.id === "bad id"));

assert.deepStrictEqual(F.filterSightings(rows, { months: [8] }).map((row) => row.id), ["b", "c"]);
assert.deepStrictEqual(F.filterSightings(rows, { siteId: "iui" }).map((row) => row.id), ["a", "b"]);
assert.deepStrictEqual(F.filterSightings(rows, { speciesId: "med-sparus-aurata" }).map((row) => row.id), ["c", "d"]);
assert.deepStrictEqual(F.filterSightings(rows, { months: [8], siteId: "iui" }).map((row) => row.id), ["b"]);
assert.deepStrictEqual(F.filterSightings(rows, { months: [8], siteId: "iui", speciesId: "med-sparus-aurata" }).map((row) => row.id), []);
assert.deepStrictEqual(F.filterSightings(rows, F.emptyFilters()).map((row) => row.id), ["a", "b", "c", "d", "e"]);
assert.deepStrictEqual(F.filterSightings(rows, { months: [1] }).map((row) => row.id), ["e"]);

assert.deepStrictEqual(F.parseObsQuery("obs?month=8,6&site=iui&species=red-amphiprion-bicinctus"), {
  months: [6, 8],
  siteId: "iui",
  speciesId: "red-amphiprion-bicinctus",
});
assert.deepStrictEqual(F.parseObsQuery("month=13,8,8&site=no spaces&species="), {
  months: [8],
  siteId: "",
  speciesId: "",
});
assert.deepStrictEqual(F.parseObsQuery(""), F.emptyFilters());
assert.deepStrictEqual(F.parseObsQuery("#obs"), F.emptyFilters());
assert.strictEqual(F.serializeObsQuery({ months: [8, 6], siteId: "iui", speciesId: "red-amphiprion-bicinctus" }), "month=6,8&site=iui&species=red-amphiprion-bicinctus");
assert.strictEqual(F.serializeObsQuery(F.emptyFilters()), "");
assert.strictEqual(F.isEmpty(F.parseObsQuery(F.serializeObsQuery({ months: [6], siteId: "iui" }))), false);
assert.ok(F.isEmpty(F.parseObsQuery("")));

const hits = F.searchSpecies(options.species, "goldie");
assert.strictEqual(hits.length, 1);
assert.strictEqual(hits[0].id, "red-pseudanthias-squamipinnis");
assert.ok(F.searchSpecies(options.species, "ספרוס").some((row) => row.id === "med-sparus-aurata"));
assert.ok(F.searchSpecies(options.species, "Amphiprion").length >= 1);
assert.strictEqual(F.searchSpecies(options.species, "zzzz").length, 0);

console.log("filters ok");
