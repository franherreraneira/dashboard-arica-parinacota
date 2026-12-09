const editorState = (() => {
  const storageKey = 'dashboard-arica-parinacota.editor.v1';
  const maxEditionLength = 512 * 1024;
  const maxEntries = 512;
  const kinds = ['texts', 'layouts'];
  const empty = () => ({texts: new Map(), layouts: new Map()});
  const clone = edition => ({
    texts: new Map(edition.texts),
    layouts: new Map(edition.layouts),
  });
  const copyValue = value => Array.isArray(value) ? [...value] : value;
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isKey = key => typeof key === 'string' && key.length > 0 && key.length <= 240 &&
    !/[\u0000-\u001f\u007f]/.test(key);
  const isLayoutItem = item => typeof item === 'string' && item.length <= 240;
  const isValue = (kind, value) => kind === 'texts'
    ? typeof value === 'string' && value.length <= 8000
    : isLayoutItem(value) || (Array.isArray(value) && value.length <= 96 && [...value].every(isLayoutItem));
  const sameValue = (left, right) => left === right ||
    (Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
      left.every((item, index) => item === right[index]));

  function readEdition(text) {
    if (typeof text !== 'string' || text.length > maxEditionLength) {
      throw new Error('El archivo de edición supera el tamaño permitido.');
    }
    const data = JSON.parse(text);
    if (!isRecord(data) || Object.keys(data).some(key => !kinds.includes(key))) {
      throw new Error('El archivo de edición tiene una estructura inválida.');
    }
    const edition = empty();
    for (const kind of kinds) {
      if (!Object.hasOwn(data, kind)) continue;
      if (!isRecord(data[kind])) throw new Error('El archivo de edición tiene una estructura inválida.');
      const entries = Object.entries(data[kind]);
      if (entries.length > maxEntries || entries.some(([key, value]) => !isKey(key) || !isValue(kind, value))) {
        throw new Error('El archivo de edición contiene valores inválidos.');
      }
      edition[kind] = new Map(entries);
    }
    return edition;
  }

  function serialize(edition, indent = 0) {
    if (kinds.some(kind => edition[kind].size > maxEntries)) {
      throw new Error('La edición supera la cantidad de elementos permitida.');
    }
    const text = JSON.stringify({
      texts: Object.fromEntries(edition.texts),
      layouts: Object.fromEntries(edition.layouts),
    }, null, indent);
    if (text.length + 1 > maxEditionLength) throw new Error('La edición supera el tamaño permitido.');
    return text;
  }

  function readSaved(fallback = empty()) {
    try {
      return readEdition(localStorage.getItem(storageKey) ?? '{}');
    } catch {
      return fallback;
    }
  }

  let published = empty();
  let saved = readSaved();
  let draft = clone(saved);

  function get(kind, key, fallback) {
    return copyValue(draft[kind].get(key) ?? published[kind].get(key) ?? fallback);
  }

  function set(kind, key, value) {
    if (!isKey(key) || !isValue(kind, value)) throw new Error('El valor de la edición no es válido.');
    draft[kind].set(key, copyValue(value));
  }

  return {
    getText: (key, fallback) => get('texts', key, fallback),
    setText: (key, value) => set('texts', key, value),
    getLayout: (key, fallback) => get('layouts', key, fallback),
    setLayout: (key, value) => set('layouts', key, value),

    save() {
      const next = readSaved(clone(saved));
      for (const kind of kinds) {
        for (const [key, value] of draft[kind]) {
          if (!sameValue(value, saved[kind].get(key))) next[kind].set(key, value);
        }
      }
      localStorage.setItem(storageKey, serialize(next));
      saved = next;
      draft = clone(saved);
    },

    discard() {
      draft = clone(saved);
    },

    async loadPublished() {
      try {
        const response = await fetch('edition.json', {cache: 'no-cache'});
        if (!response.ok) return false;
        published = readEdition(await response.text());
        return true;
      } catch {
        return false;
      }
    },

    export() {
      const effective = {
        texts: new Map([...published.texts, ...draft.texts]),
        layouts: new Map([...published.layouts, ...draft.layouts]),
      };
      return serialize(effective, 2) + '\n';
    },

    isDirty() {
      return kinds.some(kind => draft[kind].size !== saved[kind].size ||
        [...draft[kind]].some(([key, value]) => !sameValue(value, saved[kind].get(key))));
    },
  };
})();
