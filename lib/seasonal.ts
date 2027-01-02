// ── Seasonal decorations switch ─────────────────────────────────────────
// Christmas 2026: decorations are layered ON TOP of the normal design
// (snow + garland over the hero video, a small red holiday banner, Santa
// hats on the logo and the WhatsApp button, bows + a badge on the
// destination cards). Nothing of the base design is replaced.
//
// To turn everything off after the holidays: set this to `false`.
// To remove it completely: revert the "Christmas decorations" commit
// (the version before it is the pre-Christmas site).
export const CHRISTMAS_THEME = false;

// New Year 2027 at midnight in Vienna (the agency's time zone).
export const NEW_YEAR_AT = Date.parse('2027-01-01T00:00:00+01:00');
// The red banner switches to the New Year countdown from this moment.
export const COUNTDOWN_FROM = Date.parse('2026-12-26T00:00:00+01:00');
// Fireworks over the home video only on these days (Vienna date, MM-DD).
export const FIREWORK_DAYS = ['12-31', '01-01'];
