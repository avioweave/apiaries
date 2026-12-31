import { generateApiary, renderApiarySvg } from './apiary.js';

const form = document.querySelector('#planner');
const preview = document.querySelector('#preview');
const summary = document.querySelector('#summary');
const status = document.querySelector('#status');
let current;

function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function update() {
  const fields = Object.fromEntries(new FormData(form));
  try {
    current = generateApiary({
      rows: Number(fields.rows), columns: Number(fields.columns),
      rowSpacing: Number(fields.rowSpacing), columnSpacing: Number(fields.columnSpacing),
      facing: fields.facing,
    });
    preview.innerHTML = renderApiarySvg(current);
    summary.textContent = `${current.hives.length} hives · ${current.bounds.width} × ${current.bounds.depth} m footprint`;
    status.textContent = 'Plan ready to export.';
    document.querySelectorAll('[data-export]').forEach(button => { button.disabled = false; });
  } catch (error) {
    current = null;
    preview.replaceChildren();
    summary.textContent = 'Adjust the inputs to make a valid plan.';
    status.textContent = error.message;
    document.querySelectorAll('[data-export]').forEach(button => { button.disabled = true; });
  }
}

form.addEventListener('input', update);
form.addEventListener('change', update);
document.querySelector('[data-export="json"]').addEventListener('click', () => download('apiary-plan.json', 'application/json', JSON.stringify(current, null, 2)));
document.querySelector('[data-export="svg"]').addEventListener('click', () => download('apiary-plan.svg', 'image/svg+xml', renderApiarySvg(current)));
update();
