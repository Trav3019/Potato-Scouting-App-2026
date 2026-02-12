const STORAGE_KEYS = {
  yield: 'potato-scouting-yield-records',
  scouting: 'potato-scouting-field-records',
};

const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');
const yieldForm = document.getElementById('yield-form');
const scoutingForm = document.getElementById('scouting-form');
const yieldRecordsContainer = document.getElementById('yield-records');
const scoutingRecordsContainer = document.getElementById('scouting-records');

const setActiveTab = (tabId) => {
  tabs.forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabId);
  });

  panels.forEach((panel) => {
    panel.classList.toggle('active', panel.id === tabId);
  });
};

tabs.forEach((button) => {
  button.addEventListener('click', () => setActiveTab(button.dataset.tab));
});

const createSizeField = (container, labelText, name) => {
  const wrapper = document.createElement('label');
  wrapper.innerHTML = `
    ${labelText}
    <input type="number" min="0" step="1" name="${name}" placeholder="Count" />
  `;
  container.appendChild(wrapper);
};

const inchSizeGrid = document.getElementById('inch-size-grid');
for (let size = 2; size <= 3.5; size += 0.25) {
  const formatted = size.toFixed(2);
  createSizeField(inchSizeGrid, `${formatted}"`, `size-inch-${formatted}`);
}

const ounceSizeGrid = document.getElementById('ounce-size-grid');
for (let oz = 2; oz <= 10; oz += 1) {
  createSizeField(ounceSizeGrid, `${oz} oz`, `size-ounce-${oz}`);
}

const getRecords = (key) => {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveRecords = (key, records) => {
  localStorage.setItem(key, JSON.stringify(records));
};

const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error(`Could not read image: ${file.name}`));
  reader.readAsDataURL(file);
});

const filesToDataUrls = async (fileList) => {
  const files = Array.from(fileList || []);
  const imageFiles = files.filter((file) => file.type.startsWith('image/'));
  return Promise.all(imageFiles.map((file) => fileToDataUrl(file)));
};

const buildFormDataObject = (form) => {
  const payload = {};
  const formData = new FormData(form);

  for (const [name, value] of formData.entries()) {
    if (value instanceof File) {
      continue;
    }

    if (value !== '') {
      payload[name] = value;
    }
  }

  return payload;
};

const renderPhotoStrip = (photos) => {
  if (!photos.length) {
    return '<p class="record-empty">No photos attached.</p>';
  }

  return `
    <div class="photo-grid">
      ${photos.map((src, index) => `<img src="${src}" alt="Record photo ${index + 1}" />`).join('')}
    </div>
  `;
};

const renderRecordFields = (fields) => {
  const entries = Object.entries(fields);
  if (!entries.length) {
    return '<p class="record-empty">No text data entered.</p>';
  }

  return `
    <dl class="record-grid">
      ${entries.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}
    </dl>
  `;
};

const renderRecords = (container, records) => {
  if (!records.length) {
    container.innerHTML = '<p class="record-empty">No records saved yet.</p>';
    return;
  }

  const cards = records.map((record) => `
    <article class="record-card">
      <h4>${record.fields['yield-field-number'] || record.fields['scout-field-number'] || 'Record'}</h4>
      <p class="record-date">Saved: ${new Date(record.createdAt).toLocaleString()}</p>
      ${renderRecordFields(record.fields)}
      ${renderPhotoStrip(record.photos)}
    </article>
  `);

  container.innerHTML = cards.join('');
};

const saveRecordFromForm = async ({ form, storageKey, fileInputName, container }) => {
  const fields = buildFormDataObject(form);
  const fileInput = form.querySelector(`input[name="${fileInputName}"]`);
  const photos = await filesToDataUrls(fileInput?.files);

  const newRecord = {
    createdAt: new Date().toISOString(),
    fields,
    photos,
  };

  const records = getRecords(storageKey);
  records.unshift(newRecord);
  saveRecords(storageKey, records);

  form.reset();
  renderRecords(container, records);
};

yieldForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await saveRecordFromForm({
    form: yieldForm,
    storageKey: STORAGE_KEYS.yield,
    fileInputName: 'yield-photos',
    container: yieldRecordsContainer,
  });
});

scoutingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await saveRecordFromForm({
    form: scoutingForm,
    storageKey: STORAGE_KEYS.scouting,
    fileInputName: 'scouting-photos',
    container: scoutingRecordsContainer,
  });
});

renderRecords(yieldRecordsContainer, getRecords(STORAGE_KEYS.yield));
renderRecords(scoutingRecordsContainer, getRecords(STORAGE_KEYS.scouting));
