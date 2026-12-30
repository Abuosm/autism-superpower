"""Authoritative activity identifiers used by pathway orchestration."""

SOCIAL_SCENARIO_IDS = frozenset({
    "class-question",
    "class-noise",
    "class-group",
    "cafe-order",
    "cafe-menu",
    "cafe-wait",
    "park-play",
    "park-space",
    "park-break",
    "shop-item",
    "shop-change",
    "shop-queue",
})

EXPRESSION_ACTIVITY_IDS = frozenset({
    "expression-basics-v1",
})

AR_ACTIVITY_IDS = frozenset({
    "earth",
    "sun",
    "crystal",
    "cube",
    "ring",
    "cone",
    "gem",
    "prism",
})

ACTIVITY_REGISTRIES = {
    "social_scenario": SOCIAL_SCENARIO_IDS,
    "expression_activity": EXPRESSION_ACTIVITY_IDS,
    "ar_activity": AR_ACTIVITY_IDS,
}