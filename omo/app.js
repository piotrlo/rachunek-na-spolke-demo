(function (global) {
  'use strict';

  var MAX_AMOUNT_GROSZE = 99999999; // 999 999,99 zł
  var MAX_PEOPLE = 100;
  var AMOUNT_RE = /^\d{1,6}(?:[.,]\d{1,2})?$/;
  var PEOPLE_RE = /^\d{1,3}$/;

  // Zwraca kwotę w groszach albo null dla niepoprawnego wejścia.
  function parseAmount(raw) {
    if (typeof raw !== 'string') return null;
    var value = raw.trim();
    if (value === '' || !AMOUNT_RE.test(value)) return null;
    var parts = value.split(/[.,]/);
    var zloty = parseInt(parts[0], 10);
    var grosze = parts.length === 2 ? parseInt((parts[1] + '0').slice(0, 2), 10) : 0;
    var total = zloty * 100 + grosze;
    if (total < 0 || total > MAX_AMOUNT_GROSZE) return null;
    return total;
  }

  // Zwraca liczbę osób (1–100) albo null dla niepoprawnego wejścia.
  function parsePeople(raw) {
    if (typeof raw !== 'string') return null;
    var value = raw.trim();
    if (value === '' || !PEOPLE_RE.test(value)) return null;
    var count = parseInt(value, 10);
    if (count < 1 || count > MAX_PEOPLE) return null;
    return count;
  }

  // Dzieli kwotę w groszach; resztę rozdziela po 1 groszu pierwszym osobom.
  function splitBill(totalGrosze, people) {
    var base = Math.floor(totalGrosze / people);
    var remainder = totalGrosze % people;
    var shares = [];
    for (var i = 0; i < people; i += 1) {
      shares.push(base + (i < remainder ? 1 : 0));
    }
    return shares;
  }

  // Formatuje grosze jako "1 234,56 zł".
  function formatPLN(grosze) {
    var sign = grosze < 0 ? '-' : '';
    var abs = Math.abs(grosze);
    var zloty = Math.floor(abs / 100);
    var groszePart = abs % 100;
    var zlotyText = String(zloty).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    var groszeText = groszePart < 10 ? '0' + groszePart : String(groszePart);
    return sign + zlotyText + ',' + groszeText + ' zł';
  }

  // "na 1 osobę", "na 2 osoby", "na 5 osób", "na 21 osób", "na 22 osoby".
  function peopleWord(count) {
    var lastTwo = count % 100;
    var last = count % 10;
    if (count === 1) return 'osobę';
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'osoby';
    return 'osób';
  }

  function buildResultText(totalGrosze, people) {
    var shares = splitBill(totalGrosze, people);
    var lines = [
      'Rachunek ' + formatPLN(totalGrosze) + ' na ' + people + ' ' + peopleWord(people) + ':'
    ];
    var i = 0;
    while (i < shares.length) {
      var j = i;
      while (j + 1 < shares.length && shares[j + 1] === shares[i]) {
        j += 1;
      }
      if (i === j) {
        lines.push('Osoba ' + (i + 1) + ': ' + formatPLN(shares[i]));
      } else {
        lines.push('Osoby ' + (i + 1) + '–' + (j + 1) + ': po ' + formatPLN(shares[i]));
      }
      i = j + 1;
    }
    var sum = shares.reduce(function (acc, value) { return acc + value; }, 0);
    lines.push('Suma: ' + formatPLN(sum));
    return lines.join('\n');
  }

  // Podpina logikę do formularza; bezpieczne, gdy elementów brak.
  function initSplitForm(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;

    var form = doc.getElementById('split-form');
    var amountInput = doc.getElementById('amount');
    var peopleInput = doc.getElementById('people');
    var result = doc.getElementById('result');
    var error = doc.getElementById('error');
    if (!form || !amountInput || !peopleInput || !result || !error) return;

    if (!error.hasAttribute || !error.hasAttribute('role')) {
      if (error.setAttribute) error.setAttribute('role', 'alert');
    }
    if (error.hidden === undefined) error.hidden = true;

    function render() {
      var amount = parseAmount(amountInput.value);
      var people = parsePeople(peopleInput.value);
      var amountInvalid = amount === null;
      var peopleInvalid = people === null;

      if (amountInvalid || peopleInvalid) {
        result.textContent = '';
        var messages = [];
        if (amountInvalid) {
          messages.push('Kwota musi być liczbą od 0 do 999 999,99 zł, np. 100,00.');
        }
        if (peopleInvalid) {
          messages.push('Liczba osób musi być liczbą całkowitą od 1 do 100.');
        }
        error.textContent = messages.join(' ');
        error.hidden = false;
        if (amountInput.setAttribute) amountInput.setAttribute('aria-invalid', amountInvalid ? 'true' : 'false');
        if (peopleInput.setAttribute) peopleInput.setAttribute('aria-invalid', peopleInvalid ? 'true' : 'false');
        var target = amountInvalid ? amountInput : peopleInput;
        if (target.focus) target.focus();
        return;
      }

      if (amountInput.setAttribute) amountInput.setAttribute('aria-invalid', 'false');
      if (peopleInput.setAttribute) peopleInput.setAttribute('aria-invalid', 'false');
      error.textContent = '';
      error.hidden = true;
      result.textContent = buildResultText(amount, people);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      render();
    });

    if (amountInput.value.trim() === '') amountInput.value = '100,00';
    if (peopleInput.value.trim() === '') peopleInput.value = '3';
    render();
  }

  var api = {
    MAX_AMOUNT_GROSZE: MAX_AMOUNT_GROSZE,
    MAX_PEOPLE: MAX_PEOPLE,
    parseAmount: parseAmount,
    parsePeople: parsePeople,
    splitBill: splitBill,
    formatPLN: formatPLN,
    peopleWord: peopleWord,
    buildResultText: buildResultText,
    initSplitForm: initSplitForm
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { initSplitForm(document); });
    } else {
      initSplitForm(document);
    }
  }
}(typeof globalThis !== 'undefined' ? globalThis : this));
