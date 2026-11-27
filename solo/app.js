'use strict';

const form = document.querySelector('#split-form');
const amount = document.querySelector('#amount');
const people = document.querySelector('#people');
const error = document.querySelector('#error');
const result = document.querySelector('#result');

const money = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' });
const formatMoney = (cents) => money.format(cents / 100);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function showError(field, message) {
  error.hidden = false;
  error.textContent = message;
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', `${field.id}-hint error`);
  result.replaceChildren();
  field.focus();
}

function personLabel(count) {
  if (count === 1) return 'osoba';
  const last = count % 10;
  const lastTwo = count % 100;
  return last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? 'osoby' : 'osób';
}

function update() {
  error.hidden = true;
  error.textContent = '';
  for (const field of [amount, people]) {
    field.removeAttribute('aria-invalid');
    field.setAttribute('aria-describedby', `${field.id}-hint`);
  }

  const total = SplitBill.parseAmount(amount.value);
  if (total === null) {
    showError(amount, 'Wpisz kwotę od 0 do 999 999,99 zł, z maksymalnie dwiema cyframi po przecinku lub kropce.');
    return;
  }
  const count = SplitBill.parsePeople(people.value);
  if (count === null) {
    showError(people, 'Wpisz liczbę całkowitą od 1 do 100.');
    return;
  }

  const { groups, remainder } = SplitBill.splitBill(total, count);
  const list = element('ul', '', 'groups');
  list.setAttribute('aria-label', 'Udziały');
  for (const group of groups) {
    const row = element('li', '', 'group');
    row.append(
      element('span', `${group.count} ${personLabel(group.count)} po`),
      element('strong', formatMoney(group.cents)),
    );
    list.append(row);
  }
  const sum = element('div', '', 'total');
  sum.append(element('span', 'Suma'), element('strong', formatMoney(total)));
  let note = 'Każdy płaci tyle samo.';
  if (remainder === 1) note = 'Pierwsza osoba płaci o 1 gr więcej.';
  if (remainder > 1) note = `Osoby od 1 do ${remainder} płacą o 1 gr więcej.`;
  result.replaceChildren(list, sum, element('p', note, 'note'));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  update();
});
update();
