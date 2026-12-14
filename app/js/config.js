/* NakhLink — app configuration
 * Farm layout, device registry, metric definitions and alert thresholds.
 * ⚠ Thresholds are PLACEHOLDERS for the prototype. Validate them with
 *   agricultural experts and field data before real use.
 */
(function () {
  const NL = (window.NL = window.NL || {});

  NL.config = {
    version: '0.2.0',
    tickMs: 3000,              // how often simulated devices "report"
    historyStepMin: 30,        // history resolution (minutes)
    historyPoints: 48,         // 48 × 30 min = last 24 h

    farm: {
      name: 'Liwa Demo Farm',
      region: 'Liwa, Al Dhafra · Abu Dhabi',
      owner: 'Farmer',
      blocks: ['A', 'B', 'C', 'D', 'E', 'F'],
      palmsPerBlock: 80,       // 8 × 10 grid per block
      expansionPlot: 'N1',
    },

    // Irrigation schedule (hours, local time)
    irrigationWindows: [[5, 7], [17, 19]],
    lineTargetFlow: 18,        // L/min per block line while irrigating

    metrics: {
      tank_level:   { label: 'Tank level',          unit: '%',     dp: 0, warnBelow: 30, critBelow: 15, min: 0, max: 100 },
      // TDS limits from FAO salt-tolerance data for date palm (Maas & Grattan 1999: ECe threshold 4.0 dS/m,
      // slope 3.6%/dS/m), converted to irrigation water with ECe ≈ 1.5 × ECw and TDS ≈ 640 × ECw (FAO 29).
      // 2900 ppm ≈ ECw 4.5 dS/m → ~10% yield loss · 4700 ppm ≈ ECw 7.3 dS/m → ~25% yield loss
      tds:          { label: 'Salinity (TDS)',      unit: 'ppm',   dp: 0, warnAbove: 2900, critAbove: 4700 },
      // pH 6.5–8.4 is the normal range for irrigation water (FAO Irrigation & Drainage Paper 29)
      ph:           { label: 'pH',                  unit: '',      dp: 1, warnBelow: 6.5, warnAbove: 8.4 },
      turbidity:    { label: 'Turbidity',           unit: 'NTU',   dp: 1, warnAbove: 5, critAbove: 10 },
      water_temp:   { label: 'Water temperature',   unit: '°C',    dp: 1 },
      flow_total:   { label: 'Total flow',          unit: 'L/min', dp: 0 },
      soil_moisture:{ label: 'Soil moisture',       unit: '%',     dp: 0, warnBelow: 12, critBelow: 8, min: 0, max: 45 },
      // Soil ECe limits: 6.8 dS/m → ~10% yield loss, 10.9 dS/m → ~25% yield loss (FAO / Maas & Grattan 1999)
      soil_ec:      { label: 'Soil salinity (EC)',  unit: 'dS/m',  dp: 1, warnAbove: 6.8, critAbove: 10.9 },
      soil_temp:    { label: 'Soil temperature',    unit: '°C',    dp: 1 },
      air_temp:     { label: 'Air temperature',     unit: '°C',    dp: 1 },
      humidity:     { label: 'Humidity',            unit: '%',     dp: 0 },
      light:        { label: 'Light',               unit: 'klux',  dp: 0 },
      activity:     { label: 'Trunk activity index',unit: '/100',  dp: 0, warnAbove: 40, critAbove: 70, min: 0, max: 100 },
      trap_count:   { label: 'Trap captures (24 h)',unit: '',      dp: 0, warnAbove: 3, critAbove: 8 },
    },

    deviceTypes: {
      aqua:  { name: 'NakhLink AQUA',  short: 'AQUA',  focus: 'Water management',       color: '#3A8DDE', icon: 'droplet' },
      terra: { name: 'NakhLink TERRA', short: 'TERRA', focus: 'Cultivation suitability', color: '#8D6E63', icon: 'layers' },
      guard: { name: 'NakhLink GUARD', short: 'GUARD', focus: 'Palm protection',        color: '#C0392B', icon: 'shield' },
    },

    devices: [
      { id: 'AQ-01', type: 'aqua',  name: 'Water source',          location: 'Well & tank',      metrics: ['tank_level', 'tds', 'ph', 'turbidity', 'water_temp'] },
      { id: 'AQ-02', type: 'aqua',  name: 'Irrigation distribution', location: 'Main manifold',  metrics: ['flow_total'], lines: true },
      { id: 'TR-01', type: 'terra', name: 'Soil station A',        location: 'Block A', block: 'A', metrics: ['soil_moisture', 'soil_ec', 'soil_temp', 'air_temp', 'humidity', 'light'] },
      { id: 'TR-02', type: 'terra', name: 'Soil station D',        location: 'Block D', block: 'D', metrics: ['soil_moisture', 'soil_ec', 'soil_temp', 'air_temp', 'humidity', 'light'] },
      { id: 'TR-03', type: 'terra', name: 'Expansion plot survey', location: 'Plot N1 (unplanted)', block: 'N1', metrics: ['soil_moisture', 'soil_ec', 'soil_temp', 'air_temp', 'humidity', 'light'] },
      { id: 'GD-01', type: 'guard', name: 'Guard A', location: 'Block A', block: 'A', metrics: ['activity', 'trap_count'] },
      { id: 'GD-02', type: 'guard', name: 'Guard B', location: 'Block B', block: 'B', metrics: ['activity', 'trap_count'] },
      { id: 'GD-03', type: 'guard', name: 'Guard C', location: 'Block C', block: 'C', metrics: ['activity', 'trap_count'] },
      { id: 'GD-04', type: 'guard', name: 'Guard D', location: 'Block D', block: 'D', metrics: ['activity', 'trap_count'] },
      { id: 'GD-05', type: 'guard', name: 'Guard E', location: 'Block E', block: 'E', metrics: ['activity', 'trap_count'] },
      { id: 'GD-06', type: 'guard', name: 'Guard F', location: 'Block F', block: 'F', metrics: ['activity', 'trap_count'] },
    ],

    thresholdsNote: 'Salinity and pH limits are based on FAO data. Moisture and pest limits are placeholders. All need validation with local experts.',
  };
})();
