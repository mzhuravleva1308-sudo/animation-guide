/**
 * Catalog technique/style picker behind the Stop motion quick filter.
 * Matches films.technique (free text). Order follows the animation-styles guide.
 */

/**
 * @typedef {"hand-drawn" | "digital-2d" | "3d" | "stop-motion" | "rotoscope" | "cut-out" | "mixed-media" | "experimental" | "painterly" | "watercolor"} AnimationTechniqueFilterId
 */

/**
 * @typedef {{
 *   id: AnimationTechniqueFilterId,
 *   label: string,
 *   description: string,
 *   terms: readonly string[],
 * }} AnimationTechniqueFilter
 */

/**
 * @type {readonly AnimationTechniqueFilter[]}
 */
export const ANIMATION_TECHNIQUE_FILTERS = Object.freeze([
  {
    id: "hand-drawn",
    label: "Hand-drawn",
    description:
      "Films drawn by hand — pencil, paper, cels, and the slightly unstable edge of a figure.",
    terms: Object.freeze([
      "hand-drawn",
      "hand drawn",
      "traditional animation",
      "drawing on paper",
      "drawing on cels",
    ]),
  },
  {
    id: "digital-2d",
    label: "Digital 2D",
    description:
      "Flat animation made on a computer, including digital 2D and drawn 2D pipelines.",
    terms: Object.freeze([
      "2d computer",
      "digital 2d",
      "2d digital",
      "vector animation",
      "2d animation",
      "2d /",
      "/ 2d",
    ]),
  },
  {
    id: "3d",
    label: "3D",
    description: "Films built with digital models rather than flat drawings.",
    terms: Object.freeze(["3d"]),
  },
  {
    id: "stop-motion",
    label: "Stop motion",
    description:
      "Animation made with puppets, models and other physical materials.",
    terms: Object.freeze([
      "stop motion",
      "stop-motion",
      "stopmotion",
      "clay",
      "claymation",
      "plasticine",
      "puppet",
      "puppetry",
      "object animation",
      "object-animation",
    ]),
  },
  {
    id: "rotoscope",
    label: "Rotoscope",
    description: "Animation drawn over filmed movement.",
    terms: Object.freeze(["rotoscope", "rotoscoping", "rotoscoped"]),
  },
  {
    id: "cut-out",
    label: "Cut-out",
    description:
      "Cut-out and silhouette animation, made from flat shapes and layered figures.",
    terms: Object.freeze(["cut-out", "cutout", "silhouette"]),
  },
  {
    id: "mixed-media",
    label: "Mixed media",
    description:
      "Films that combine collage, mixed techniques, or more than one method.",
    terms: Object.freeze([
      "mixed techniques",
      "mixed media",
      "mixed-media",
      "mixed animation",
      "collage",
    ]),
  },
  {
    id: "experimental",
    label: "Experimental",
    description:
      "Films that play with materials, movement and form beyond familiar animation conventions.",
    terms: Object.freeze(["experimental"]),
  },
  {
    id: "painterly",
    label: "Painterly",
    description:
      "Animation that looks painted — brushwork, pigment, paint-on-glass.",
    terms: Object.freeze([
      "painted animation",
      "painted 2d",
      "paint-on-glass",
      "oil-painting",
      "oil painting",
      "digital painting",
      "painterly",
      "loose brushwork",
    ]),
  },
  {
    id: "watercolor",
    label: "Watercolor",
    description:
      "Films with a washed, translucent, paper-wet look.",
    terms: Object.freeze(["watercolor", "watercolour"]),
  },
]);

const FILTER_BY_ID = new Map(
  ANIMATION_TECHNIQUE_FILTERS.map((row) => [row.id, row])
);

const FILTER_ID_SET = new Set(ANIMATION_TECHNIQUE_FILTERS.map((row) => row.id));

/**
 * @param {unknown} value
 * @returns {value is AnimationTechniqueFilterId}
 */
export function isAnimationTechniqueFilter(value) {
  return typeof value === "string" && FILTER_ID_SET.has(value);
}

/**
 * @param {string | null | undefined} technique
 * @param {AnimationTechniqueFilterId} filterId
 */
export function techniqueMatchesFilter(technique, filterId) {
  const spec = FILTER_BY_ID.get(filterId);
  if (!spec) {
    return false;
  }

  const haystack = String(technique ?? "").toLowerCase();
  if (!haystack) {
    return false;
  }

  if (spec.terms.some((term) => haystack.includes(term))) {
    return true;
  }

  if (filterId === "digital-2d") {
    return haystack
      .split(",")
      .map((part) => part.trim())
      .some((part) => part === "2d" || part.startsWith("2d "));
  }

  return false;
}

/**
 * @param {{ technique?: string | null }} film
 * @param {AnimationTechniqueFilterId} filterId
 */
export function filmMatchesTechniqueFilter(film, filterId) {
  return techniqueMatchesFilter(film?.technique, filterId);
}

/**
 * PostgREST `or` clause prefiltering films.technique for the given techniques.
 * Broader than the matcher — always re-check with {@link filmMatchesTechniqueFilter}.
 *
 * @param {readonly string[]} filterIds
 * @returns {string | null}
 */
export function buildTechniqueOrFilter(filterIds) {
  const terms = new Set();
  for (const id of filterIds ?? []) {
    const spec = FILTER_BY_ID.get(/** @type {AnimationTechniqueFilterId} */ (id));
    for (const term of spec?.terms ?? []) {
      terms.add(term);
    }
    if (id === "digital-2d") {
      // The matcher also accepts a bare "2D" part.
      terms.add("2d");
    }
  }
  return terms.size > 0
    ? [...terms].map((term) => `technique.ilike.%${term}%`).join(",")
    : null;
}

/**
 * Technique chips that match at least one film in the slice.
 *
 * @param {Array<{ technique?: string | null }>} films
 * @returns {AnimationTechniqueFilter[]}
 */
export function listTechniqueFiltersPresentOnFilms(films) {
  return ANIMATION_TECHNIQUE_FILTERS.filter((row) =>
    (films ?? []).some((film) => filmMatchesTechniqueFilter(film, row.id))
  );
}

/**
 * @param {string | null | undefined} technique
 */
export function isStopMotionTechnique(technique) {
  return techniqueMatchesFilter(technique, "stop-motion");
}
