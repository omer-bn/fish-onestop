/* Filters for the observations atlas on the static GitHub Pages catalog.

Month, site, and species filters combine with AND. Options are taken
only from the published sightings, so a month, site, or species that
never appears in the data is not offered. Sightings with no usable
date drop out when a month is selected. An empty filter set means
every sighting stays visible.
*/
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof root !== "undefined") root.FishFilters = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/;

  function monthOf(value) {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const month = Number(match[2]);
    if (month < 1 || month > 12) return null;
    return month;
  }

  function safeId(value) {
    const id = String(value || "");
    return ID_RE.test(id) ? id : "";
  }

  function uniqueSortedMonths(sightings) {
    const found = new Set();
    (sightings || []).forEach(function (row) {
      const month = monthOf(row && row.date);
      if (month) found.add(month);
    });
    return Array.from(found).sort(function (a, b) { return a - b; });
  }

  function uniqueSites(sightings) {
    const index = new Map();
    (sightings || []).forEach(function (row) {
      const id = safeId(row && row.siteId);
      if (!id) return;
      const next = {
        id: id,
        english: String((row && (row.siteEnglish || row.site_english)) || "").trim(),
        hebrew: String((row && (row.siteHebrew || row.site_hebrew)) || "").trim(),
      };
      if (!index.has(id)) index.set(id, next);
      else {
        const prev = index.get(id);
        if (!prev.english && next.english) prev.english = next.english;
        if (!prev.hebrew && next.hebrew) prev.hebrew = next.hebrew;
      }
    });
    return Array.from(index.values()).sort(function (a, b) {
      return String(a.english || a.id).localeCompare(String(b.english || b.id), "en");
    });
  }

  function uniqueSpecies(sightings) {
    const index = new Map();
    (sightings || []).forEach(function (row) {
      const id = safeId(row && row.speciesId);
      if (!id) return;
      const next = {
        id: id,
        latin: String((row && row.latin) || "").trim(),
        english: String((row && row.english) || "").trim(),
        hebrew: String((row && row.hebrew) || "").trim(),
      };
      if (!index.has(id)) index.set(id, next);
      else {
        const prev = index.get(id);
        if (!prev.latin && next.latin) prev.latin = next.latin;
        if (!prev.english && next.english) prev.english = next.english;
        if (!prev.hebrew && next.hebrew) prev.hebrew = next.hebrew;
      }
    });
    return Array.from(index.values()).sort(function (a, b) {
      return String(a.latin || a.id).localeCompare(String(b.latin || b.id), "en");
    });
  }

  function optionsFromSightings(sightings) {
    return {
      months: uniqueSortedMonths(sightings),
      sites: uniqueSites(sightings),
      species: uniqueSpecies(sightings),
    };
  }

  function normalizeMonths(values) {
    const found = new Set();
    (Array.isArray(values) ? values : [values]).forEach(function (value) {
      const month = Number(value);
      if (Number.isInteger(month) && month >= 1 && month <= 12) found.add(month);
    });
    return Array.from(found).sort(function (a, b) { return a - b; });
  }

  function emptyFilters() {
    return { months: [], siteId: "", speciesId: "" };
  }

  function isEmpty(filters) {
    const next = filters || emptyFilters();
    return !next.months.length && !next.siteId && !next.speciesId;
  }

  function parseObsQuery(raw) {
    const filters = emptyFilters();
    const text = String(raw || "");
    const query = text.indexOf("?") >= 0 ? text.slice(text.indexOf("?") + 1) : text;
    if (!query) return filters;
    const params = new URLSearchParams(query);
    const monthRaw = params.getAll("month").join(",");
    if (monthRaw) {
      filters.months = normalizeMonths(monthRaw.split(/[,\s]+/).filter(Boolean));
    }
    filters.siteId = safeId(params.get("site"));
    filters.speciesId = safeId(params.get("species"));
    return filters;
  }

  function serializeObsQuery(filters) {
    const parts = [];
    const months = normalizeMonths(filters && filters.months);
    if (months.length) parts.push("month=" + months.join(","));
    const siteId = safeId(filters && filters.siteId);
    const speciesId = safeId(filters && filters.speciesId);
    if (siteId) parts.push("site=" + encodeURIComponent(siteId));
    if (speciesId) parts.push("species=" + encodeURIComponent(speciesId));
    return parts.join("&");
  }

  function matchesSearch(row, query) {
    if (!query) return true;
    const hay = [row.english, row.hebrew, row.latin, row.id].join(" ").toLowerCase();
    return hay.indexOf(query) !== -1;
  }

  function searchSpecies(options, query) {
    const q = String(query || "").trim().toLowerCase();
    return (options || []).filter(function (row) { return matchesSearch(row, q); });
  }

  function filterSightings(sightings, filters) {
    const next = filters || emptyFilters();
    const months = normalizeMonths(next.months);
    const siteId = safeId(next.siteId);
    const speciesId = safeId(next.speciesId);
    return (sightings || []).filter(function (row) {
      if (!row) return false;
      if (months.length) {
        const month = monthOf(row.date);
        if (!month || months.indexOf(month) === -1) return false;
      }
      if (siteId && row.siteId !== siteId) return false;
      if (speciesId && row.speciesId !== speciesId) return false;
      return true;
    });
  }

  return {
    monthOf: monthOf,
    optionsFromSightings: optionsFromSightings,
    parseObsQuery: parseObsQuery,
    serializeObsQuery: serializeObsQuery,
    filterSightings: filterSightings,
    searchSpecies: searchSpecies,
    isEmpty: isEmpty,
    emptyFilters: emptyFilters,
  };
});
