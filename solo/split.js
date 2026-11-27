'use strict';

const SplitBill = (() => {
  function parseAmount(value) {
    const match = /^([0-9]+)(?:[,.]([0-9]{1,2}))?$/.exec(value.trim());
    if (!match) return null;

    const whole = match[1].replace(/^0+/, '');
    if (whole.length > 6) return null;
    const fraction = (match[2] ?? '').padEnd(2, '0');
    return Number(whole) * 100 + Number(fraction);
  }

  function parsePeople(value) {
    const text = value.trim();
    if (!/^[0-9]+$/.test(text)) return null;
    const people = Number(text);
    return people >= 1 && people <= 100 ? people : null;
  }

  function splitBill(total, people) {
    const base = Math.floor(total / people);
    const remainder = total % people;
    const groups = [];
    if (remainder) groups.push({ count: remainder, cents: base + 1 });
    groups.push({ count: people - remainder, cents: base });
    return { groups, remainder };
  }

  return { parseAmount, parsePeople, splitBill };
})();

if (typeof module === 'object') module.exports = SplitBill;
