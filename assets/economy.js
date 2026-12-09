// Annualised case inputs, in roubles. Rates are the ceilings from appendix 1.
const yearlyRepeats = 12 * (5040 * 125 + 1152 * 850);
const yearlyShifts = 12 * (2200 * 950 + 1680 * 1400);
const yearlyOperations = 12 * (400000 + 564000 + 288000 + 480000);
const roubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
const repeatShare = document.getElementById('repeat-share');
const shiftShare = document.getElementById('shift-share');

function updateEconomy() {
  const repeats = repeatShare.valueAsNumber;
  const shifts = shiftShare.valueAsNumber;
  const saved = (yearlyRepeats * repeats + yearlyShifts * shifts) / 100;
  document.getElementById('repeat-pct').value = repeats + '%';
  document.getElementById('shift-pct').value = shifts + '%';
  document.getElementById('econ-gross').textContent = roubles.format(saved);
  document.getElementById('econ-net').textContent = roubles.format(saved - yearlyOperations);
}
repeatShare.addEventListener('input', updateEconomy);
shiftShare.addEventListener('input', updateEconomy);
updateEconomy();
